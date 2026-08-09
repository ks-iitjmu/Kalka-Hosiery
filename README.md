# Kalka Hosiery — online shop

An e-commerce site for a woollen knitwear business: cardigans, pullovers, jackets,
kids' knitwear and accessories. Customers register, browse, and pay online; the shop
owner runs everything from an admin dashboard without touching code.

Built with Next.js 16 (App Router), MongoDB/Mongoose, Tailwind v4 and Razorpay.

---

## Running it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values — see below
npm run seed                 # sample products, categories and an admin account
npm run dev                  # http://localhost:3000
```

Useful commands:

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (also typechecks) |
| `npm run typecheck` | Types only |
| `npm run seed` | Fill empty collections with sample data |
| `npm run seed -- --fresh` | **Wipe** products/categories/settings, then reseed |
| `npm run db:clear` | Show what would be deleted (dry run) |
| `npm run db:clear -- --yes` | **Delete all products and categories.** Keeps orders, accounts and settings |
| `npm run story:load -- --yes` | Rewrite the Our Story page from `scripts/set-about-story.mts`. Keeps chapter photographs; replaces the words. One-off convenience — the page is normally edited at `/admin/settings` |

### Orders are never deleted

There is no way to delete an order — no button in the admin panel, no script, no code
path anywhere in this project. That is deliberate, not an omission.

An order is the record that money changed hands. It is what you reconcile against the
Razorpay statement, what answers "did this customer actually pay?", and what an
accountant will ask for. A delete button would let one careless click destroy that, and
the convenience it buys is worth nothing by comparison.

For an order that will not be fulfilled, set its status to **cancelled** in
`/admin/orders`. That returns the items to stock and keeps the trail intact.

Note the honest limit: this guarantee covers the application. Anyone holding the
MongoDB connection string can still alter the database directly, so treat `MONGODB_URI`
as the sensitive credential it is.

If the dev server refuses to start claiming another one is already running, delete the
`.next` folder — an abrupt shutdown leaves a stale lock behind.

---

## Environment variables

Everything lives in `.env.local`, which is git-ignored. Never commit real secrets.

**Required to run at all**

| Variable | Where to get it |
|---|---|
| `MONGODB_URI` | MongoDB Atlas → Connect → Drivers. Include the database name before the `?`. Whitelist your IP under Network Access, or the connection times out with a vague error. |
| `AUTH_SECRET` | Generate: `openssl rand -base64 48`. Changing it signs everyone out. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; your real domain in production. Used for emails, sitemap and OG images. |

**Payments** — Razorpay dashboard → Settings → API Keys

| Variable | Notes |
|---|---|
| `RAZORPAY_KEY_ID` | Test keys (`rzp_test_…`) need no KYC. There is **no** `NEXT_PUBLIC_` variant — the key id reaches the browser through the checkout server action. |
| `RAZORPAY_KEY_SECRET` | Server only. |
| `RAZORPAY_WEBHOOK_SECRET` | **Not issued by Razorpay — you invent it.** See the deployment section. |

**Images** — Cloudinary dashboard → API Keys. All three are required; without them the
admin panel falls back to pasting image URLs.

`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

**Email** — [resend.com](https://resend.com)

| Variable | Notes |
|---|---|
| `RESEND_API_KEY` | Without it, emails print to the terminal instead of sending — handy for testing password resets. |
| `EMAIL_FROM` | ⚠️ The shared `onboarding@resend.dev` sender **only delivers to the address the Resend account was registered with.** To email real customers, verify your own domain in Resend and use e.g. `Kalka Hosiery <orders@yourdomain.com>`. |

**Seeding**

`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` create the first admin account. This is the
only place `role: "admin"` is ever assigned — there is deliberately no way to promote an
account from the web interface.

---

## Putting your own products in

Everything is added through the admin panel at `/admin` — no code, no database
tools. Sign in with the seeded admin account.

**Categories come first.** A product must belong to one, so `/admin/categories`
before `/admin/products`. Give each a name (Cardigans, Pullovers…) and a tile
image. Use the **arrows** in the list to order them — that order is what
customers see, and the top three become the home page tiles. New categories are
added to the end.

**Every image field takes either an upload or a link.** Upload straight from a
phone or computer, or press "Paste a URL" for a picture already online. That
applies to product photos, the rotating hero images, the heritage photo and
category tiles alike.

**Then products,** at `/admin/products → New product`:

1. **Name and description.** The web address fills itself in from the name. Put
   the wool type and washing instructions in the full description — customers
   ask about both. Blank lines separate paragraphs.
2. **Photos.** Upload straight from your phone or computer. The first photo is
   the one shown on listing pages, and the arrows reorder them. Shoot against a
   plain wall in daylight; it makes more difference than anything in the code.
3. **Sizes, colours, prices and stock.** Don't type fifteen rows by hand — use
   **Add a size/colour grid**: tick the sizes, tick the colours, set one price
   and a starting stock count, and every combination is created for you with
   SKUs. Then correct individual rows where the price or stock actually differs.
   Adding a colour later re-runs the grid without disturbing counts you've set.
4. **Visible in the shop** is off until you tick it, so you can build a product
   over several sittings without customers seeing it half-finished.

**Then your own words,** at `/admin/settings`: business name, the year your
father started, the story, phone, WhatsApp, address, opening hours, delivery
charges — plus the numbers strip, the "why choose us" promises and customer
quotes on the home page. Leave any of those three empty and that section simply
disappears from the site rather than showing blanks.

**The Our Story page is written as chapters.** Each chapter takes a small gold
label ("Chapter 1 · 2010"), a title, the text, and an optional photograph.
Photographs alternate left and right down the page by themselves — just add the
chapters in order. A chapter with no photograph runs as a narrower centred
column instead of stretching across the page. The closing quote below the last
chapter hides itself if you leave it empty.

A settings document saved before chapters existed still renders: with no
chapters, the page falls back to the heritage photo beside one long passage, the
way it worked before.

Everything appears on the shop immediately. There is no deploy step.

## How it's put together

```
src/
  app/
    (storefront)/    customer-facing pages, shared header/footer
    admin/           dashboard — plain and dense, not styled like the shop
    actions/         server actions (forms, checkout, admin CRUD)
    api/             webhook + Cloudinary upload signature
  components/        ui/ primitives, then one folder per area
  lib/               db, auth, queries, validation, shipping, razorpay
  models/            Mongoose schemas
scripts/seed.mts     sample data, runs on Node's native TypeScript
```

A few decisions worth knowing before changing things:

- **Prices are never trusted from the browser.** The cart sends product and variant ids
  plus quantities; both the cart page and checkout re-read every price from MongoDB.
  Editing `localStorage` changes nothing about what gets charged.
- **`proxy.ts` is not an authorization boundary.** It only redirects signed-out visitors.
  Every page and action that acts on a user's behalf calls `getCurrentUser()` /
  `requireAdmin()`, which re-check the database. That's why demoting an admin takes effect
  immediately instead of when their cookie expires.
- **Order items are snapshots.** Name, variant label and price are copied onto the order,
  so editing or deleting a product never rewrites order history.
- **Stock is decremented atomically**, guarded by `stock >= qty`, so two people buying the
  last jacket cannot both succeed.
- **The webhook and the browser callback race deliberately.** Whichever confirms the
  payment first wins; the other becomes a no-op. This is what makes a closed tab
  mid-payment harmless, and Razorpay's retries safe.
- **Site copy lives in the database** (`SiteSettings`), so the home page, footer and
  contact details are editable from `/admin/settings` without a deploy.
- **Cloudinary resizes the images, not Next.** `src/lib/cloudinary-loader.ts` rewrites
  Cloudinary URLs to ask for `f_auto,q_auto,w_<width>,c_limit`, so the browser gets a
  right-sized WebP straight from the CDN. Next's built-in optimizer would instead pull the
  full-size original to the server and resize it there, under a hard seven-second budget —
  the phone photographs uploaded from the admin panel are several megabytes each, and that
  fetch overran the budget on a slow connection, returning 500 for some images and not
  others. A 5.4 MB PNG comes down as a 25 KB WebP this way. Non-Cloudinary URLs pass through
  untouched, so a pasted link from any host still renders.

---

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new). The defaults are correct.
3. Add every variable from `.env.local` under **Settings → Environment Variables**, with
   `NEXT_PUBLIC_SITE_URL` set to your real domain.
4. In MongoDB Atlas → Network Access, allow Vercel to connect. `0.0.0.0/0` is the simple
   option; tightening it means maintaining Vercel's IP ranges.
5. Deploy.

### Then set up the webhook

Razorpay needs a public URL, so this only works after deploying.

1. Razorpay dashboard → **Settings → Webhooks → Add New Webhook**.
2. URL: `https://yourdomain.com/api/webhooks/razorpay`
3. **Secret:** type any strong random string you choose — Razorpay does not generate this.
   Put the identical string in `RAZORPAY_WEBHOOK_SECRET` on Vercel.
4. Subscribe to `payment.captured`, `payment.failed` and `order.paid`.
5. Redeploy so the new variable is picked up.

Without the webhook, payments still work — but an order paid in a tab that was closed
before the callback fired would stay `pending`. Don't go live without it.

### Going live with real money

Swap the Razorpay test keys for live ones. This requires the business KYC to be approved
in the Razorpay dashboard. Test thoroughly first: test mode accepts card
`4111 1111 1111 1111` with any future expiry and any CVV.

---

## First things to do after deploying

1. Sign in with the seeded admin account and **change its password immediately**.
2. `/admin/settings` — replace every placeholder: business name, year established, city,
   the story, phone, WhatsApp, address, opening hours, delivery charges.
3. `/admin/categories` and `/admin/products` — remove the sample knitwear and add the real
   range with real photographs. `npm run seed -- --fresh` clears the samples in one go.
4. Check the shop on a phone. Placeholder photos flatter a layout; real ones tell the truth.
