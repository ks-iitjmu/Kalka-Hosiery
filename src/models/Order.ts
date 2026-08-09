import mongoose from "mongoose";

// Mongoose is CommonJS: destructuring the default export keeps this file
// importable both by Next.js and by plain `node` for scripts/*.mts.
const { Schema } = mongoose;

export const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrderItem {
  productId: mongoose.Types.ObjectId;
  variantId: mongoose.Types.ObjectId;
  /** Snapshotted at purchase time so later edits don't rewrite history. */
  name: string;
  variantLabel: string;
  price: number;
  qty: number;
  image?: string;
}

export interface IShippingAddress {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IOrder {
  _id: mongoose.Types.ObjectId;
  orderNumber: string;
  userId: mongoose.Types.ObjectId;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: "razorpay";
  paymentStatus: "pending" | "paid" | "failed";
  razorpay?: { orderId?: string; paymentId?: string; signature?: string };
  status: OrderStatus;
  /** Set once, when payment is first confirmed — guards double stock decrement. */
  stockAdjustedAt?: Date;
  paidAt?: Date;

  /** Who cancelled, so the refund queue can show whether the customer asked. */
  cancelledBy?: "customer" | "admin";
  cancelledAt?: Date;
  cancellationReason?: string;

  /**
   * Money owed back on a cancelled order that was paid for.
   * `processing` is claimed atomically before calling Razorpay, so a
   * double-click cannot issue two refunds for the same payment.
   */
  refund: {
    status: "none" | "processing" | "processed" | "failed";
    razorpayRefundId?: string;
    /** Rupees actually refunded — always the full order total. */
    amount?: number;
    processedAt?: Date;
    error?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    variantLabel: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
    image: { type: String },
  },
  { _id: false },
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: { type: [OrderItemSchema], required: true },
    shippingAddress: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    subtotal: { type: Number, required: true, min: 0 },
    shipping: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["razorpay"], default: "razorpay" },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
      index: true,
    },
    razorpay: {
      orderId: { type: String, index: true },
      paymentId: { type: String },
      signature: { type: String },
    },
    status: { type: String, enum: ORDER_STATUSES, default: "placed", index: true },
    stockAdjustedAt: { type: Date },
    paidAt: { type: Date },

    cancelledBy: { type: String, enum: ["customer", "admin"] },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, trim: true, maxlength: 300 },

    refund: {
      status: {
        type: String,
        enum: ["none", "processing", "processed", "failed"],
        default: "none",
        index: true,
      },
      razorpayRefundId: { type: String },
      amount: { type: Number, min: 0 },
      processedAt: { type: Date },
      error: { type: String },
    },
  },
  { timestamps: true },
);

// "My orders", newest first
OrderSchema.index({ userId: 1, createdAt: -1 });
// Admin order list, newest first
OrderSchema.index({ createdAt: -1 });

export const Order =
  (mongoose.models.Order as mongoose.Model<IOrder>) ||
  mongoose.model<IOrder>("Order", OrderSchema);

/** Human-friendly, sortable order number, e.g. ORD-250804-4821. */
export function generateOrderNumber(): string {
  const now = new Date();
  const stamp = [
    String(now.getFullYear()).slice(-2),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${stamp}-${random}`;
}
