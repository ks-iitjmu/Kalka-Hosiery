/**
 * Deletes every product and category so the shop can be filled with real data
 * by hand from the admin panel.
 *
 *   npm run db:clear -- --yes
 *
 * Requires `--yes` because it is irreversible.
 *
 * What it does NOT touch:
 *   - Orders. Their items are snapshots (name, variant, price copied at
 *     purchase time), so order history stays readable even with the products
 *     gone.
 *   - User accounts, including your admin login.
 *   - Enquiries.
 *   - Site settings — clearing those would leave the storefront with nothing to
 *     render. Edit them at /admin/settings instead.
 *
 * ORDERS ARE NEVER DELETED BY ANY CODE IN THIS PROJECT — not here, not in the
 * admin panel, not by any script. An order is the record that money changed
 * hands, and that record has to survive careless clicks, well-meaning cleanups
 * and future refactors alike. Use the "cancelled" status for the business case
 * of an order that will not be fulfilled; it keeps the audit trail and returns
 * stock to the shelf.
 */

import mongoose from "mongoose";

import { Category } from "../src/models/Category.ts";
import { Product } from "../src/models/Product.ts";
import { Order } from "../src/models/Order.ts";

const confirmed = process.argv.includes("--yes");

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("\n  MONGODB_URI is not set. Check .env.local.\n");
    process.exit(1);
  }

  await mongoose.connect(uri);

  const products = await Product.countDocuments();
  const categories = await Category.countDocuments();
  const orders = await Order.countDocuments();

  if (!confirmed) {
    console.log(
      `\n  This will permanently delete ${products} product(s) and ` +
        `${categories} categor(y/ies).\n` +
        `  ${orders} order(s), your accounts and site settings are left alone.\n\n` +
        `  Re-run with --yes to go ahead:\n\n` +
        `      npm run db:clear -- --yes\n`,
    );
    await mongoose.disconnect();
    return;
  }

  const removedProducts = await Product.deleteMany({});
  // Products are deleted first so no category is left with orphans pointing at it
  const removedCategories = await Category.deleteMany({});

  console.log(
    `\n  Deleted ${removedProducts.deletedCount} product(s) and ` +
      `${removedCategories.deletedCount} categor(y/ies).\n` +
      `  ${orders} order(s) kept — their item details are stored on the order itself.\n\n` +
      `  Next: add your categories at /admin/categories, then your products at\n` +
      `  /admin/products. Products need a category to exist first.\n`,
  );

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
