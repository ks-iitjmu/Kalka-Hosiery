import mongoose from "mongoose";

// Mongoose is CommonJS: destructuring the default export keeps this file
// importable both by Next.js and by plain `node` for scripts/*.mts.
const { Schema } = mongoose;

/**
 * Price and stock live on the *variant*, not the product — a product is a
 * family of buyable things (500g / 1kg, S / M / L) and each has its own price
 * and its own inventory.
 */
export interface IVariant {
  _id: mongoose.Types.ObjectId;
  /**
   * Human-readable name for this exact combination, e.g. "L · Navy".
   * Always set, because orders and the cart display it verbatim — that keeps
   * order history readable no matter how the attributes below change.
   */
  label: string;
  /**
   * Structured attributes for knitwear. When present the product page renders
   * a size row and colour swatches instead of one long list of variants.
   * Both optional so non-apparel products can still use a plain `label`.
   */
  size?: string;
  color?: { name: string; hex?: string };
  sku?: string;
  /** Selling price in whole rupees. */
  price: number;
  /** Optional "was" price, shown struck through when higher than `price`. */
  mrp?: number;
  stock: number;
}

export interface IProductImage {
  url: string;
  publicId?: string;
  alt?: string;
}

export interface IProduct {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  category: mongoose.Types.ObjectId;
  images: IProductImage[];
  variants: IVariant[];
  isActive: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VariantSchema = new Schema<IVariant>({
  label: { type: String, required: true, trim: true },
  size: { type: String, trim: true },
  color: {
    type: {
      name: { type: String, required: true, trim: true },
      // Swatch colour; falls back to a neutral chip when absent
      hex: { type: String, trim: true },
    },
    default: undefined,
  },
  sku: { type: String, trim: true },
  price: { type: Number, required: true, min: 0 },
  mrp: { type: Number, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
});

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    shortDescription: { type: String, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String },
          alt: { type: String },
        },
      ],
      default: [],
    },
    variants: {
      type: [VariantSchema],
      required: true,
      validate: {
        validator: (v: IVariant[]) => v.length > 0,
        message: "A product needs at least one variant.",
      },
    },
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Search uses a case-insensitive regex rather than a text index: for a catalog
// this size a partial match ("hamp" → "Celebration Hamper") is far more useful
// than a text index's whole-word matching.
// Featured-products query on the home page
ProductSchema.index({ isActive: 1, isFeatured: -1, createdAt: -1 });

/** Lowest variant price — what the listing shows as "from ₹X". */
ProductSchema.virtual("priceFrom").get(function (this: IProduct) {
  return Math.min(...this.variants.map((v) => v.price));
});

ProductSchema.set("toJSON", { virtuals: true });
ProductSchema.set("toObject", { virtuals: true });

export const Product =
  (mongoose.models.Product as mongoose.Model<IProduct>) ||
  mongoose.model<IProduct>("Product", ProductSchema);
