/**
 * Seeds the database with sample content so the storefront has something real
 * to render before your father's actual products and photos arrive.
 *
 *   npm run seed          # fills empty collections, leaves existing data alone
 *   npm run seed -- --fresh   # wipes products/categories/settings first
 *
 * SAMPLE DATA IS PLACEHOLDER. Replace it from the admin panel in Phase 7 —
 * `--fresh` exists precisely so you can clear it in one command.
 *
 * Runs on Node's native TypeScript support; no build step, no tsx.
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { Category } from "../src/models/Category.ts";
import { Product } from "../src/models/Product.ts";
import { User } from "../src/models/User.ts";
import { SiteSettings } from "../src/models/SiteSettings.ts";
import {
  SAMPLE_CATEGORIES,
  SAMPLE_PRODUCTS,
  SAMPLE_SETTINGS,
  sampleProductImages,
} from "../src/lib/sample-content.ts";

const fresh = process.argv.includes("--fresh");

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(
      "\n  MONGODB_URI is not set.\n" +
        "  Copy .env.example to .env.local and paste your MongoDB Atlas connection string.\n",
    );
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("connected to MongoDB");

  if (fresh) {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      SiteSettings.deleteMany({}),
    ]);
    console.log("cleared categories, products and settings (--fresh)");
  }

  // --- Categories ---------------------------------------------------------
  const categoryIds = new Map<string, mongoose.Types.ObjectId>();
  for (const category of SAMPLE_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true, returnDocument: "after" },
    );
    categoryIds.set(category.slug, doc._id);
  }
  // Report what's actually in the database, not what we tried to write — a
  // count taken from the source array would hide a failed upsert.
  console.log(`categories ready (${await Category.countDocuments()})`);

  // --- Products -----------------------------------------------------------
  for (const [index, { categorySlug, ...product }] of SAMPLE_PRODUCTS.entries()) {
    const category = categoryIds.get(categorySlug);
    if (!category) {
      throw new Error(
        `Product "${product.slug}" refers to category "${categorySlug}", which does not exist.`,
      );
    }

    await Product.findOneAndUpdate(
      { slug: product.slug },
      {
        $setOnInsert: {
          ...product,
          category,
          isActive: true,
          images: sampleProductImages(index, product.name),
        },
      },
      { upsert: true, returnDocument: "after" },
    );
  }

  const productCount = await Product.countDocuments();
  console.log(`products ready (${productCount})`);

  // Loudly flag any sample product that didn't make it into the database,
  // rather than reporting the size of the source array and moving on.
  const storedSlugs = new Set(
    (await Product.find({}).select("slug").lean()).map((p) => p.slug),
  );
  const missing = SAMPLE_PRODUCTS.filter((p) => !storedSlugs.has(p.slug));
  if (missing.length > 0) {
    throw new Error(
      `These products failed to save: ${missing.map((p) => p.slug).join(", ")}`,
    );
  }

  // --- Site settings ------------------------------------------------------
  await SiteSettings.findOneAndUpdate(
    {},
    { $setOnInsert: SAMPLE_SETTINGS },
    { upsert: true, returnDocument: "after" },
  );
  console.log("site settings ready");

  // --- Admin account ------------------------------------------------------
  // The only place `role: "admin"` is ever assigned outside an existing admin.
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const existing = await User.findOne({ email: adminEmail.toLowerCase() });
    if (existing) {
      console.log(`admin already exists (${adminEmail}) — left untouched`);
    } else {
      await User.create({
        name: "Shop Owner",
        email: adminEmail.toLowerCase(),
        passwordHash: await bcrypt.hash(adminPassword, 12),
        role: "admin",
      });
      console.log(`admin created (${adminEmail})`);
    }
  } else {
    console.log(
      "skipped admin — set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env.local",
    );
  }

  await mongoose.disconnect();
  console.log("\ndone.\n");
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
