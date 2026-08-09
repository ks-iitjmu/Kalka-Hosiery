import mongoose from "mongoose";

// Mongoose is CommonJS: destructuring the default export keeps this file
// importable both by Next.js and by plain `node` for scripts/*.mts.
const { Schema } = mongoose;

/**
 * A single document holding every piece of storefront copy. The home page,
 * footer and contact page all read from here, so the shop owner can rewrite
 * the site's narrative from the admin panel without a deploy.
 */
export interface ISiteSettings {
  _id: mongoose.Types.ObjectId;
  businessName: string;
  tagline: string;
  establishedYear: number;
  city: string;

  hero: {
    eyebrow: string;
    heading: string;
    subhead: string;
    /**
     * Rotating hero images. More than one turns the hero into a slow
     * crossfading slideshow.
     */
    images: { url: string; publicId?: string; alt?: string }[];
    /**
     * Superseded by `images`. Kept so settings saved before the slideshow
     * existed still render — `getSiteSettings` folds it into `images` when the
     * array is empty. Safe to drop once every install has re-saved settings.
     */
    image?: string;
  };
  stats: { value: string; label: string }[];
  heritage: { heading: string; body: string; image: string; signature?: string };
  features: { icon: string; title: string; body: string }[];
  testimonials: { quote: string; name: string; city?: string }[];

  contact: {
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    hours: string;
    mapEmbedUrl?: string;
  };
  socials: { instagram?: string; facebook?: string; youtube?: string };

  /**
   * The Our Story page. `body` is the short lede under the heading; the story
   * proper is told as `chapters`, each an optional photograph beside a passage
   * of text. `body` used to hold the entire story, so a settings document with
   * no chapters still renders it as one block — see the About page.
   */
  aboutPage: {
    heading: string;
    body: string;
    chapters: { year: string; title: string; body: string; image?: string }[];
    quote: string;
    quoteAuthor: string;
  };

  /** Flat shipping fee in rupees, waived above `freeShippingAbove`. */
  shippingFlatRate: number;
  freeShippingAbove: number;

  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    businessName: { type: String, required: true, default: "Your Business" },
    tagline: { type: String, default: "" },
    establishedYear: { type: Number, default: new Date().getFullYear() },
    city: { type: String, default: "" },

    hero: {
      eyebrow: { type: String, default: "" },
      heading: { type: String, default: "" },
      subhead: { type: String, default: "" },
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
      // Legacy single image — see the interface above
      image: { type: String, default: "" },
    },
    stats: {
      type: [{ value: String, label: String }],
      default: [],
    },
    heritage: {
      heading: { type: String, default: "" },
      body: { type: String, default: "" },
      image: { type: String, default: "" },
      signature: { type: String, default: "" },
    },
    features: {
      type: [{ icon: String, title: String, body: String }],
      default: [],
    },
    testimonials: {
      type: [{ quote: String, name: String, city: String }],
      default: [],
    },

    contact: {
      phone: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      email: { type: String, default: "" },
      address: { type: String, default: "" },
      hours: { type: String, default: "" },
      mapEmbedUrl: { type: String, default: "" },
    },
    socials: {
      instagram: { type: String, default: "" },
      facebook: { type: String, default: "" },
      youtube: { type: String, default: "" },
    },

    aboutPage: {
      heading: { type: String, default: "" },
      body: { type: String, default: "" },
      chapters: {
        type: [
          {
            year: { type: String, default: "" },
            title: { type: String, default: "" },
            body: { type: String, default: "" },
            image: { type: String, default: "" },
          },
        ],
        default: [],
      },
      quote: { type: String, default: "" },
      quoteAuthor: { type: String, default: "" },
    },

    shippingFlatRate: { type: Number, default: 60 },
    freeShippingAbove: { type: Number, default: 999 },
  },
  { timestamps: true },
);

export const SiteSettings =
  (mongoose.models.SiteSettings as mongoose.Model<ISiteSettings>) ||
  mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);
