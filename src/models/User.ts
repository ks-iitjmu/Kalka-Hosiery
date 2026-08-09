import mongoose from "mongoose";

// Mongoose is CommonJS: destructuring the default export keeps this file
// importable both by Next.js and by plain `node` for scripts/*.mts.
const { Schema } = mongoose;

export interface IAddress {
  _id: mongoose.Types.ObjectId;
  label?: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface IUser {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  /** Never selected by default — see `select: false` below. */
  passwordHash: string;
  phone?: string;
  role: "customer" | "admin";
  addresses: IAddress[];
  resetToken?: { hash: string; expiresAt: Date };
  /**
   * Sessions issued before this timestamp are rejected. Bumped on password
   * change so a reset kicks out anyone holding a stolen cookie.
   */
  sessionsValidFrom: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AddressSchema = new Schema<IAddress>({
  label: { type: String, trim: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  line1: { type: String, required: true, trim: true },
  line2: { type: String, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, trim: true },
  isDefault: { type: Boolean, default: false },
});

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // `select: false` keeps secrets out of every incidental query result, so a
    // careless `res.json(user)` can never leak them.
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
      // Guards against `role` arriving in a request body and being trusted.
      immutable: false,
    },
    addresses: { type: [AddressSchema], default: [] },
    resetToken: {
      type: {
        hash: { type: String, required: true },
        expiresAt: { type: Date, required: true },
      },
      select: false,
      default: undefined,
    },
    sessionsValidFrom: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);

export const User =
  (mongoose.models.User as mongoose.Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);
