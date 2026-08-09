"use server";

import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Order, generateOrderNumber } from "@/models/Order";
import { Product } from "@/models/Product";
import { getSiteSettings } from "@/lib/queries";
import { calculateShipping } from "@/lib/shipping";
import {
  createRazorpayOrder,
  razorpayConfigured,
  razorpayKeyId,
  verifyPaymentSignature,
} from "@/lib/razorpay";
import { fulfilOrder, failOrder } from "@/lib/fulfil-order";
import { addressSchema } from "@/lib/validation";
import { sendOrderConfirmation } from "@/lib/order-email";

export type CheckoutStart =
  | {
      ok: true;
      orderNumber: string;
      razorpayOrderId: string;
      amountInPaise: number;
      keyId: string;
      customer: { name: string; email: string; phone: string };
    }
  | { ok: false; error: string };

/**
 * Creates the order and its Razorpay counterpart.
 *
 * Every price is re-read from MongoDB here. The client sends only ids and
 * quantities — whatever it claims a jacket costs is ignored entirely.
 */
export async function startCheckout(input: {
  items: { productId: string; variantId: string; qty: number }[];
  addressId?: string;
  newAddress?: Record<string, string>;
  saveAddress?: boolean;
}): Promise<CheckoutStart> {
  const user = await requireUser();

  if (!razorpayConfigured) {
    return {
      ok: false,
      error:
        "Online payment isn't set up yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.local.",
    };
  }

  if (input.items.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }

  await connectDB();

  // --- Delivery address ---------------------------------------------------
  const account = await User.findById(user.id).select("addresses name email phone");
  if (!account) return { ok: false, error: "Account not found." };

  let shippingAddress;

  if (input.addressId) {
    // Scoped to this user's own address book — an id from elsewhere finds nothing
    const saved = account.addresses.find(
      (address) => String(address._id) === input.addressId,
    );
    if (!saved) return { ok: false, error: "That address is no longer saved." };

    shippingAddress = {
      name: saved.name,
      phone: saved.phone,
      line1: saved.line1,
      line2: saved.line2,
      city: saved.city,
      state: saved.state,
      pincode: saved.pincode,
    };
  } else {
    const parsed = addressSchema.safeParse(input.newAddress ?? {});
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Please check the address.",
      };
    }

    // `label` ("Home", "Office") belongs to the address book, not to the
    // order's delivery address — so it's picked out field by field here.
    shippingAddress = {
      name: parsed.data.name,
      phone: parsed.data.phone,
      line1: parsed.data.line1,
      line2: parsed.data.line2,
      city: parsed.data.city,
      state: parsed.data.state,
      pincode: parsed.data.pincode,
    };

    if (input.saveAddress) {
      account.addresses.push({
        ...parsed.data,
        isDefault: account.addresses.length === 0,
      } as never);
      await account.save();
    }
  }

  // --- Re-price everything from the database ------------------------------
  const products = await Product.find({
    _id: { $in: input.items.map((item) => item.productId) },
    isActive: true,
  })
    .select("name slug images variants")
    .lean();

  const byId = new Map(products.map((product) => [String(product._id), product]));

  const items = [];

  for (const requested of input.items) {
    const product = byId.get(requested.productId);
    const variant = product?.variants.find(
      (v) => String(v._id) === requested.variantId,
    );

    if (!product || !variant) {
      return {
        ok: false,
        error: "An item in your cart is no longer available. Please review it.",
      };
    }

    const qty = Math.floor(requested.qty);
    if (!Number.isFinite(qty) || qty < 1) {
      return { ok: false, error: "Invalid quantity." };
    }

    if (variant.stock < qty) {
      return {
        ok: false,
        error: `Only ${variant.stock} left of ${product.name} (${variant.label}). Please reduce the quantity.`,
      };
    }

    items.push({
      productId: product._id,
      variantId: variant._id,
      // Snapshotted so later price edits never rewrite this order
      name: product.name,
      variantLabel: variant.label,
      price: variant.price,
      qty,
      image: product.images[0]?.url,
    });
  }

  const settings = await getSiteSettings();
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = calculateShipping(subtotal, settings);
  const total = subtotal + shipping;

  // --- Create the order ---------------------------------------------------
  const orderNumber = generateOrderNumber();

  let razorpayOrder;
  try {
    razorpayOrder = await createRazorpayOrder({
      amountInRupees: total,
      receipt: orderNumber,
      notes: { orderNumber, userId: user.id },
    });
  } catch (error) {
    console.error("[startCheckout] Razorpay order failed", error);
    return {
      ok: false,
      error: "Could not reach the payment provider. Please try again.",
    };
  }

  await Order.create({
    orderNumber,
    userId: user.id,
    items,
    shippingAddress,
    subtotal,
    shipping,
    total,
    paymentMethod: "razorpay",
    paymentStatus: "pending",
    status: "placed",
    razorpay: { orderId: razorpayOrder.id },
  });

  return {
    ok: true,
    orderNumber,
    razorpayOrderId: razorpayOrder.id,
    amountInPaise: razorpayOrder.amount,
    keyId: razorpayKeyId,
    customer: {
      name: account.name,
      email: account.email,
      phone: account.phone ?? shippingAddress.phone,
    },
  };
}

/**
 * Called by the browser after Razorpay's modal reports success.
 *
 * This is a convenience path so the customer sees confirmation immediately —
 * the webhook is the authoritative one, and either may arrive first.
 */
export async function confirmPayment(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): Promise<{ ok: boolean; orderNumber?: string; error?: string }> {
  await requireUser();

  if (!verifyPaymentSignature(input)) {
    console.warn("[confirmPayment] signature mismatch", input.razorpayOrderId);
    return { ok: false, error: "We could not verify that payment." };
  }

  const result = await fulfilOrder({
    razorpayOrderId: input.razorpayOrderId,
    razorpayPaymentId: input.razorpayPaymentId,
    signature: input.signature,
  });

  if (!result.ok || !result.order) {
    return { ok: false, error: "Order not found." };
  }

  // Only email on the transition, not on a repeat confirmation
  if (result.reason !== "already-fulfilled") {
    await sendOrderConfirmation(result.order);
  }

  return { ok: true, orderNumber: result.order.orderNumber };
}

export async function markPaymentFailed(razorpayOrderId: string) {
  await requireUser();
  await failOrder(razorpayOrderId);
}
