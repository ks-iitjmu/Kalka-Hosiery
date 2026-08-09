import "server-only";

import { connectDB } from "./db";
import type mongoose from "mongoose";
import { Order, type IOrder, type OrderStatus } from "@/models/Order";
import { serialize } from "./utils";

/**
 * A customer may call off an order only before the shop has started packing it.
 * After that they need to ring — cancelling something already boxed or handed
 * to a courier is the shop's decision, not a button.
 */
export const CUSTOMER_CANCELLABLE: OrderStatus[] = ["placed", "confirmed"];

export function customerCanCancel(order: {
  status: OrderStatus;
  paymentStatus: string;
}): boolean {
  return CUSTOMER_CANCELLABLE.includes(order.status);
}

/** Cancelled, money taken, not yet given back — the refund queue. */
export function needsRefund(order: {
  status: OrderStatus;
  paymentStatus: string;
  refund?: { status?: string };
}): boolean {
  return (
    order.status === "cancelled" &&
    order.paymentStatus === "paid" &&
    order.refund?.status !== "processed"
  );
}

/**
 * Settled business: delivered, or cancelled with nothing outstanding (either it
 * was never paid, or the money has been returned).
 */
export function isArchived(order: {
  status: OrderStatus;
  paymentStatus: string;
  refund?: { status?: string };
}): boolean {
  if (order.status === "delivered") return true;
  return order.status === "cancelled" && !needsRefund(order);
}

/**
 * The three admin lists partition every order exactly once — none appears in
 * two places, none falls through the gaps:
 *
 *   Orders   still being fulfilled   status is not cancelled or delivered
 *   Refunds  money owed back         cancelled + paid + not yet refunded
 *   Archive  settled                 delivered, or cancelled with nothing owed
 *
 * An order awaiting a refund deliberately leaves the Orders list: there is no
 * packing or posting left to do on it, only money to return.
 */
const ACTIVE_FILTER: mongoose.QueryFilter<IOrder> = {
  status: { $nin: ["cancelled", "delivered"] },
};

/**
 * Mongo equivalent of `isArchived`, for querying rather than filtering.
 * Typed as `QueryFilter` because Mongoose's strict inference can't follow
 * nested `$or`/`$and` object literals.
 */
const ARCHIVED_FILTER: mongoose.QueryFilter<IOrder> = {
  $or: [
    { status: "delivered" },
    {
      $and: [
        { status: "cancelled" },
        {
          $or: [
            { paymentStatus: { $ne: "paid" } },
            { "refund.status": "processed" },
          ],
        },
      ],
    },
  ],
};

const REFUND_QUEUE_FILTER: mongoose.QueryFilter<IOrder> = {
  status: "cancelled",
  paymentStatus: "paid",
  "refund.status": { $ne: "processed" },
};

export type OrderView = {
  _id: string;
  orderNumber: string;
  items: {
    productId: string;
    name: string;
    variantLabel: string;
    price: number;
    qty: number;
    image?: string;
  }[];
  shippingAddress: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  subtotal: number;
  shipping: number;
  total: number;
  paymentStatus: "pending" | "paid" | "failed";
  status: OrderStatus;
  createdAt: string;
  paidAt?: string;
  cancelledBy?: "customer" | "admin";
  cancelledAt?: string;
  cancellationReason?: string;
  refund?: {
    status: "none" | "processing" | "processed" | "failed";
    razorpayRefundId?: string;
    amount?: number;
    processedAt?: string;
    error?: string;
  };
};

/**
 * Fetches one order **for a specific customer**.
 *
 * The userId filter is part of the query rather than a check afterwards, so
 * there is no code path where a wrong id could return someone else's order.
 */
export async function getOrderForUser(
  orderNumber: string,
  userId: string,
): Promise<OrderView | null> {
  await connectDB();

  const order = await Order.findOne({ orderNumber, userId }).lean();
  return order ? (serialize(order) as unknown as OrderView) : null;
}

export async function getOrdersForUser(userId: string): Promise<OrderView[]> {
  await connectDB();

  const orders = await Order.find({ userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return serialize(orders) as unknown as OrderView[];
}

export type AdminOrderView = OrderView & { userId: string };

/**
 * Orders still needing fulfilment work. Cancelled ones move to Refunds or the
 * Archive, so this list only ever holds things that can still be packed and
 * posted.
 */
export async function getActiveOrders(limit = 200): Promise<AdminOrderView[]> {
  await connectDB();

  const orders = await Order.find(ACTIVE_FILTER)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return serialize(orders) as unknown as AdminOrderView[];
}

/** Cancelled and paid for, with the money not yet returned. Oldest first —
 *  the customer who has been waiting longest should be dealt with first. */
export async function getRefundQueue(): Promise<AdminOrderView[]> {
  await connectDB();

  const orders = await Order.find(REFUND_QUEUE_FILTER)
    .sort({ cancelledAt: 1, createdAt: 1 })
    .lean();

  return serialize(orders) as unknown as AdminOrderView[];
}

/** Delivered, or cancelled with nothing outstanding. */
export async function getArchivedOrders(limit = 500): Promise<AdminOrderView[]> {
  await connectDB();

  const orders = await Order.find(ARCHIVED_FILTER)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return serialize(orders) as unknown as AdminOrderView[];
}

export async function countRefundsDue(): Promise<number> {
  await connectDB();
  return Order.countDocuments(REFUND_QUEUE_FILTER);
}

export const STATUS_TONE: Record<
  OrderStatus,
  "neutral" | "gold" | "green" | "red"
> = {
  placed: "neutral",
  confirmed: "gold",
  packed: "gold",
  shipped: "gold",
  delivered: "green",
  cancelled: "red",
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
