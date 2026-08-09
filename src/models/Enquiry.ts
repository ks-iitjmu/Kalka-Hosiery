import mongoose from "mongoose";

// Mongoose is CommonJS: destructuring the default export keeps this file
// importable both by Next.js and by plain `node` for scripts/*.mts.
const { Schema } = mongoose;

export interface IEnquiry {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  message: string;
  status: "new" | "read" | "responded";
  createdAt: Date;
  updatedAt: Date;
}

const EnquirySchema = new Schema<IEnquiry>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["new", "read", "responded"],
      default: "new",
      index: true,
    },
  },
  { timestamps: true },
);

EnquirySchema.index({ createdAt: -1 });

export const Enquiry =
  (mongoose.models.Enquiry as mongoose.Model<IEnquiry>) ||
  mongoose.model<IEnquiry>("Enquiry", EnquirySchema);
