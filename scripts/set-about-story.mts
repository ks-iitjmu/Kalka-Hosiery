/**
 * Writes the Kalka Hosiery family story onto the Our Story page.
 *
 *   npm run story:load
 *
 * This is a convenience for getting a long piece of writing into the database
 * once, without retyping it into a browser textarea. It is **not** the way the
 * page is maintained — everything it writes is editable at /admin/settings →
 * "Our Story page", and that is where any later change should be made. Running
 * this again would overwrite edits made there, so it asks for `--yes`.
 *
 * Only the `aboutPage` fields are touched. Chapter photographs are left empty
 * deliberately: real family photographs belong here, and they are added from
 * the admin panel where you can see them.
 */

import mongoose from "mongoose";

import { SiteSettings } from "../src/models/SiteSettings.ts";

const confirmed = process.argv.includes("--yes");

const HEADING = "The Thread of Legacy: From Kalka to the World";

const BODY =
  "Kalka Hosiery is a family business built over three generations — from a leap of faith in 2010 to the looms running in Ludhiana today. This is how it happened.";

const CHAPTERS = [
  {
    year: "Chapter 1 · 2010",
    title: "The Leap of Faith",
    body:
      "Every great journey begins with a vision. In 2010, our founder, Late Shri Jagdish Kumar Sharma, alongside his son Sandeep Sharma, made a defining decision: to leave Kalka behind and move to Ludhiana, the woollen capital of India.\n\nThey set out to build a brand that stood for authenticity, warmth and uncompromised quality. With humble beginnings centred around traditional dyed wool, Kalka Hosiery was born out of sheer grit, long hours and a deep-rooted passion for textiles.",
    image: "",
  },
  {
    year: "Chapter 2",
    title: "The Evolution of Craft",
    body:
      "Over the years, the textile world changed rapidly. Modern machinery arrived, wool types transformed, and customer preferences shifted toward lighter, finer and more versatile fabrics.\n\nThrough every industry shift, Kalka Hosiery adapted and upgraded. We moved from traditional dyed wool to premium modern blends and state-of-the-art knitting techniques. Yet amid all the changes in threads and textures, what remained constant was our legacy — the commitment to quality that Shri Jagdish Kumar Sharma built into the foundation of our business.",
    image: "",
  },
  {
    year: "Chapter 3 · 2019",
    title: "Carrying the Torch",
    body:
      "In 2019, our family faced a profound loss with the passing of our visionary founder, Shri Jagdish Kumar Sharma.\n\nStepping up during an emotional transition, Sandeep Sharma took full charge of the business. Honouring his father's memory, he kept the looms running, strengthened our manufacturing standards, and ensured that the name Kalka Hosiery continued to mean trust and dependability to our partners and patrons.",
    image: "",
  },
  {
    year: "Chapter 4 · Today",
    title: "Tradition Meets Technology",
    body:
      "Today, a new chapter is unfolding.\n\nRepresenting the third generation, Kunal Sharma — currently pursuing his B.Tech in Mathematics and Computing at IIT Jammu — has stepped in to bridge the gap between classic craftsmanship and modern technology.\n\nBy bringing data analytics, digital tools and e-commerce infrastructure to the core manufacturing business, we are taking Kalka Hosiery beyond traditional storefronts and directly to customers nationwide.",
    image: "",
  },
];

const QUOTE =
  "We aren't just selling woollens; we are sharing a decade-old family story spun with warmth, hard work and modern precision.";

const QUOTE_AUTHOR = "— The Sharma Family";

/** The "Why Choose Kalka Hosiery?" promises, shown as the features strip. */
const FEATURES = [
  {
    icon: "gem",
    title: "A decade of trust",
    body: "Built on family values and refined over 15+ years in Ludhiana.",
  },
  {
    icon: "sparkles",
    title: "Evolving comfort",
    body: "Premium modern woollen blends crafted for durability and soft comfort.",
  },
  {
    icon: "scale",
    title: "Direct-to-consumer efficiency",
    body: "Tech-enabled operations ensuring fair pricing without compromising quality.",
  },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("\n  MONGODB_URI is not set. Check .env.local.\n");
    process.exit(1);
  }

  if (!confirmed) {
    console.log(
      "\n  This overwrites the Our Story page with the family story.\n" +
        "  Anything you have since edited at /admin/settings will be replaced.\n\n" +
        "  Re-run with --yes to go ahead:\n\n" +
        "      npm run story:load -- --yes\n",
    );
    process.exit(0);
  }

  await mongoose.connect(uri);

  // Photographs are added from the admin panel and are not in this file, so a
  // straight overwrite would silently wipe them. Carry across any photograph
  // already attached to a chapter of the same title.
  const existing: { aboutPage?: { chapters?: { title: string; image?: string }[] } } | null =
    await SiteSettings.findOne({}).lean();

  const photographs = new Map(
    (existing?.aboutPage?.chapters ?? [])
      .filter((chapter) => chapter.image)
      .map((chapter) => [chapter.title, chapter.image as string]),
  );

  const chapters = CHAPTERS.map((chapter) => ({
    ...chapter,
    image: photographs.get(chapter.title) ?? chapter.image,
  }));

  const kept = chapters.filter((chapter) => chapter.image).length;

  const result = await SiteSettings.updateOne(
    {},
    {
      $set: {
        "aboutPage.heading": HEADING,
        "aboutPage.body": BODY,
        "aboutPage.chapters": chapters,
        "aboutPage.quote": QUOTE,
        "aboutPage.quoteAuthor": QUOTE_AUTHOR,
        features: FEATURES,
      },
    },
    { upsert: true },
  );

  if (result.matchedCount === 0 && result.upsertedCount === 0) {
    console.error("\n  Could not write settings.\n");
    process.exit(1);
  }

  console.log(
    `\n  Our Story page updated — ${chapters.length} chapters, ${FEATURES.length} promises.\n` +
      `  Photographs kept: ${kept}. Add the rest at /admin/settings.\n`,
  );

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
