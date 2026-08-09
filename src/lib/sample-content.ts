/**
 * Placeholder storefront content for a woollen knitwear business.
 *
 * Two consumers:
 *   1. `scripts/seed.mts` writes this into MongoDB.
 *   2. `lib/queries.ts` serves it when no MONGODB_URI is configured, so the
 *      site renders before an Atlas cluster exists.
 *
 * The structure is real; the words, prices and photos are placeholders meant to
 * be replaced from the admin panel. Anything marked TODO needs your father's
 * actual details.
 */

/** Deterministic placeholder photo — swap for Cloudinary uploads later. */
export const photo = (seed: string, w = 900, h = 1125) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

// --- Shared knitwear attributes ---------------------------------------------

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;

export const COLORS = {
  navy: { name: "Navy", hex: "#1F2A44" },
  charcoal: { name: "Charcoal", hex: "#3A3A3C" },
  camel: { name: "Camel", hex: "#A9814F" },
  bottle: { name: "Bottle Green", hex: "#1F4436" },
  maroon: { name: "Maroon", hex: "#5E1F26" },
  oatmeal: { name: "Oatmeal", hex: "#D6C7AE" },
  black: { name: "Black", hex: "#141414" },
  grey: { name: "Grey Melange", hex: "#8E8E93" },
} as const;

type ColorKey = keyof typeof COLORS;

/**
 * Expands sizes × colours into individual variants, since every combination is
 * separately priced and separately counted in stock.
 *
 * `stockFor` lets the sample data look realistic — middle sizes sell out, edge
 * sizes linger — rather than every row having the same number.
 */
function grid(options: {
  sizes: readonly string[];
  colors: readonly ColorKey[];
  price: number;
  mrp?: number;
  skuPrefix: string;
  stockFor?: (size: string, color: ColorKey) => number;
}) {
  const { sizes, colors, price, mrp, skuPrefix, stockFor } = options;

  return colors.flatMap((colorKey) =>
    sizes.map((size) => {
      const color = COLORS[colorKey];
      return {
        label: `${size} · ${color.name}`,
        size,
        color: { name: color.name, hex: color.hex },
        sku: `${skuPrefix}-${size}-${colorKey.slice(0, 3).toUpperCase()}`,
        price,
        mrp,
        stock: stockFor ? stockFor(size, colorKey) : 12,
      };
    }),
  );
}

/** Mid sizes move fastest; XXL tends to sit. */
const typicalStock = (size: string) =>
  ({ S: 6, M: 14, L: 16, XL: 9, XXL: 4 })[size] ?? 8;

// --- Categories -------------------------------------------------------------

export const SAMPLE_CATEGORIES = [
  {
    name: "Cardigans",
    slug: "cardigans",
    description: "Buttoned and zippered, in pure and blended wool.",
    image: { url: photo("cat-cardigans", 900, 1200) },
    sortOrder: 1,
  },
  {
    name: "Pullovers",
    slug: "pullovers",
    description: "Round neck, V-neck and high neck for everyday warmth.",
    image: { url: photo("cat-pullovers", 900, 1200) },
    sortOrder: 2,
  },
  {
    name: "Jackets",
    slug: "jackets",
    description: "Heavier knits and quilted linings for the coldest weeks.",
    image: { url: photo("cat-jackets", 900, 1200) },
    sortOrder: 3,
  },
  {
    name: "Kids' Knitwear",
    slug: "kids-knitwear",
    description: "The same wool, cut smaller and knitted softer.",
    image: { url: photo("cat-kids", 900, 1200) },
    sortOrder: 4,
  },
  {
    name: "Caps & Mufflers",
    slug: "caps-mufflers",
    description: "The finishing pieces, in matching colours.",
    image: { url: photo("cat-accessories", 900, 1200) },
    sortOrder: 5,
  },
];

// --- Products ---------------------------------------------------------------

export const SAMPLE_PRODUCTS = [
  {
    name: "Classic Button Cardigan",
    slug: "classic-button-cardigan",
    categorySlug: "cardigans",
    shortDescription: "Full-sleeve pure wool cardigan with horn-finish buttons.",
    description:
      "A cardigan cut the way they used to be cut — full length in the body, generous in the sleeve, and knitted tightly enough to hold its shape after a season of daily wear.\n\nKnitted from pure merino-blend wool on our own machines. Ribbed cuffs and hem, reinforced button placket.\n\nCare: hand wash cold, or dry clean. Dry flat in shade — never hang a wet woollen.",
    isFeatured: true,
    variants: grid({
      sizes: SIZES,
      colors: ["navy", "charcoal", "camel"],
      price: 1499,
      mrp: 1899,
      skuPrefix: "CBC",
      stockFor: typicalStock,
    }),
  },
  {
    name: "Cable Knit Cardigan",
    slug: "cable-knit-cardigan",
    categorySlug: "cardigans",
    shortDescription: "Traditional cable pattern, hand-finished seams.",
    description:
      "The cable pattern is the slowest thing we make and the one we are asked for most. Each panel is knitted separately and joined by hand.\n\nHeavier than the Classic — this is a proper winter cardigan, not a layering piece.",
    isFeatured: true,
    variants: grid({
      sizes: ["M", "L", "XL", "XXL"],
      colors: ["oatmeal", "maroon"],
      price: 1899,
      mrp: 2399,
      skuPrefix: "CKC",
      stockFor: typicalStock,
    }),
  },
  {
    name: "V-Neck Pullover",
    slug: "v-neck-pullover",
    categorySlug: "pullovers",
    shortDescription: "Fine gauge, light enough to wear under a blazer.",
    description:
      "A thin-gauge pullover that sits flat under a jacket without bunching at the shoulder. The one our office customers buy three of at a time.\n\nFine merino blend, ribbed neck, cuffs and hem.",
    isFeatured: true,
    variants: grid({
      sizes: SIZES,
      colors: ["navy", "grey", "bottle"],
      price: 999,
      mrp: 1299,
      skuPrefix: "VNP",
      stockFor: typicalStock,
    }),
  },
  {
    name: "High Neck Pullover",
    slug: "high-neck-pullover",
    categorySlug: "pullovers",
    shortDescription: "Full collar, ribbed throughout, for real cold.",
    description:
      "A high collar that actually stays up, in a rib that recovers instead of stretching out after a week.\n\nMade for mornings on a bike and for houses that never quite warm up.",
    isFeatured: true,
    variants: grid({
      sizes: ["S", "M", "L", "XL"],
      colors: ["black", "charcoal"],
      price: 1249,
      skuPrefix: "HNP",
      stockFor: typicalStock,
    }),
  },
  {
    name: "Quilted Wool Jacket",
    slug: "quilted-wool-jacket",
    categorySlug: "jackets",
    shortDescription: "Knitted outer, quilted lining, full-length zip.",
    description:
      "Our warmest piece. A dense woollen outer over a quilted polyfill lining, with a full-length zip and two lined side pockets.\n\nWindproof enough for an open scooter and light enough to wear indoors.",
    isFeatured: true,
    variants: grid({
      sizes: ["M", "L", "XL", "XXL"],
      colors: ["navy", "black", "bottle"],
      price: 2799,
      mrp: 3499,
      skuPrefix: "QWJ",
      stockFor: typicalStock,
    }),
  },
  {
    name: "Zipper Sports Jacket",
    slug: "zipper-sports-jacket",
    categorySlug: "jackets",
    shortDescription: "Lighter knit with a stand collar and side pockets.",
    description:
      "A lighter jacket for the shoulder weeks — October and March — when a full woollen is too much but a shirt is not enough.",
    isFeatured: false,
    variants: grid({
      sizes: SIZES,
      colors: ["grey", "maroon"],
      price: 1699,
      mrp: 1999,
      skuPrefix: "ZSJ",
      stockFor: typicalStock,
    }),
  },
  {
    name: "Kids' Cable Pullover",
    slug: "kids-cable-pullover",
    categorySlug: "kids-knitwear",
    shortDescription: "Softer yarn, no scratch, sizes 2 to 10 years.",
    description:
      "Knitted from a softer, non-itch yarn because children will simply refuse to wear anything else.\n\nRoomy through the body so it lasts more than one winter.",
    isFeatured: true,
    variants: grid({
      sizes: ["2-3Y", "4-5Y", "6-7Y", "8-10Y"],
      colors: ["maroon", "navy", "oatmeal"],
      price: 749,
      mrp: 949,
      skuPrefix: "KCP",
      stockFor: () => 15,
    }),
  },
  {
    name: "Kids' Hooded Cardigan",
    slug: "kids-hooded-cardigan",
    categorySlug: "kids-knitwear",
    shortDescription: "Zip front with a lined hood.",
    description:
      "A zip rather than buttons, because small hands manage zips. Lined hood, two patch pockets.",
    isFeatured: false,
    variants: grid({
      sizes: ["2-3Y", "4-5Y", "6-7Y"],
      colors: ["bottle", "charcoal"],
      price: 899,
      skuPrefix: "KHC",
      stockFor: () => 10,
    }),
  },
  {
    name: "Ribbed Woollen Cap",
    slug: "ribbed-woollen-cap",
    categorySlug: "caps-mufflers",
    shortDescription: "Double-fold rib, one size, six colours.",
    description:
      "A double-fold rib cap that covers the ears properly. Knitted in the same yarn as our pullovers, so it matches.",
    isFeatured: false,
    variants: [
      {
        label: "Free Size · Navy",
        size: "Free Size",
        color: COLORS.navy,
        sku: "RWC-FS-NAV",
        price: 299,
        mrp: 399,
        stock: 40,
      },
      {
        label: "Free Size · Charcoal",
        size: "Free Size",
        color: COLORS.charcoal,
        sku: "RWC-FS-CHA",
        price: 299,
        mrp: 399,
        stock: 35,
      },
      {
        label: "Free Size · Maroon",
        size: "Free Size",
        color: COLORS.maroon,
        sku: "RWC-FS-MAR",
        price: 299,
        stock: 0,
      },
    ],
  },
  {
    name: "Lambswool Muffler",
    slug: "lambswool-muffler",
    categorySlug: "caps-mufflers",
    shortDescription: "Long weave, fringed ends, warm without bulk.",
    description:
      "Long enough to wrap twice. Soft lambswool that does not itch at the neck, with hand-knotted fringes.",
    isFeatured: false,
    variants: [
      {
        label: "One Size · Camel",
        size: "One Size",
        color: COLORS.camel,
        sku: "LWM-OS-CAM",
        price: 449,
        mrp: 599,
        stock: 22,
      },
      {
        label: "One Size · Grey Melange",
        size: "One Size",
        color: COLORS.grey,
        sku: "LWM-OS-GRE",
        price: 449,
        stock: 18,
      },
    ],
  },
];

// --- Site settings ----------------------------------------------------------

export const SAMPLE_SETTINGS = {
  // TODO: replace with the real registered business name
  businessName: "Kalka Hosiery",
  tagline: "Woollens knitted to last the winter.",
  // TODO: the year your father actually started
  establishedYear: 1985,
  // TODO: your city
  city: "Your City",

  hero: {
    eyebrow: "Est. 1985 · Woollen Knitwear",
    heading: "Woollens knitted to last the winter.",
    subhead:
      "Cardigans, pullovers and jackets made on our own machines — the same weight of wool, the same finish, winter after winter.",
    // Several so the rotating hero is visible straight away
    images: [
      { url: photo("hero-knit-1", 1200, 1500), alt: "" },
      { url: photo("hero-knit-2", 1200, 1500), alt: "" },
      { url: photo("hero-knit-3", 1200, 1500), alt: "" },
    ],
  },

  stats: [
    { value: "40+", label: "Winters in business" },
    { value: "80+", label: "Styles knitted" },
    { value: "25,000+", label: "Garments sold" },
    { value: "60+", label: "Cities delivered to" },
  ],

  heritage: {
    heading: "Four decades of knitting woollens for Indian winters.",
    body: "The business began with two hand-operated knitting machines and a single style of pullover. The machines have changed; the standard has not. We still knit our own panels, still finish seams by hand, and still refuse the thin yarn that makes a garment cheap to produce and useless by January.\n\nWhat began as a counter selling to one town now ships across the country. The customer who buys a cardigan today is buying the same construction their parents did.",
    image: photo("heritage-workshop", 1200, 1500),
    signature: "— The family",
  },

  features: [
    {
      icon: "gem",
      title: "Pure wool, honest weight",
      body: "No thin yarn passed off as heavy. What the label says is what you get.",
    },
    {
      icon: "scale",
      title: "Mill-direct pricing",
      body: "We knit what we sell, so there is no middleman in the price.",
    },
    {
      icon: "truck",
      title: "Dispatch in two days",
      body: "Packed flat so the garment reaches you without a crease or a snag.",
    },
    {
      icon: "sparkles",
      title: "Easy size exchange",
      body: "Wrong fit? Exchange it within seven days, unworn, no questions.",
    },
  ],

  testimonials: [
    {
      quote:
        "I have three of their cardigans, the oldest one is nine years old, and it has not pilled or lost shape once.",
      name: "Rajesh M.",
      city: "Dehradun",
    },
    {
      quote:
        "Ordered two pullovers for my parents. The wool is genuinely heavy — not the thin stuff you get online for the same price.",
      name: "Priya S.",
      city: "Lucknow",
    },
    {
      quote:
        "The size was slightly small and they exchanged it in three days without any argument. That is rare now.",
      name: "Amandeep K.",
      city: "Chandigarh",
    },
  ],

  contact: {
    // TODO: real shop details
    phone: "+91 90000 00000",
    whatsapp: "+91 90000 00000",
    email: "hello@example.com",
    address: "Shop address, Your City, State 000000",
    hours: "Monday to Saturday, 10am – 8pm",
    mapEmbedUrl: "",
  },

  socials: { instagram: "", facebook: "", youtube: "" },

  aboutPage: {
    heading: "Our story",
    body: "Replace this from the admin panel with the full version of your family's story — when the business started, what your father learned from whom, and why the woollens are made the way they are.",
    chapters: [
      {
        year: "Chapter 1 · The beginning",
        title: "Where it started",
        body: "Add your chapters from the admin panel. Each one takes a small label, a title, a passage of text and an optional photograph — the photographs alternate sides down the page on their own.",
        image: photo("about-chapter-1", 1200, 1500),
      },
    ],
    quote: "",
    quoteAuthor: "",
  },

  shippingFlatRate: 79,
  freeShippingAbove: 1499,
};

/** The three placeholder photos each sample product gets. */
export function sampleProductImages(index: number, name: string) {
  return ["a", "b", "c"].map((suffix) => ({
    url: photo(`knit-${index}-${suffix}`),
    alt: name,
  }));
}
