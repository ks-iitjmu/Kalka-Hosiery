"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { saveSettingsAction } from "@/app/actions/admin-misc";
import type { AdminFormState } from "@/app/actions/admin-products";
import { AdminButton, Panel } from "./ui";
import { ImageManager } from "./ImageManager";
import { RepeatableRows } from "./RepeatableRows";
import type { SettingsData } from "@/lib/queries";

const initialState: AdminFormState = { status: "idle" };

/** Must match the ICONS map in components/home/Features.tsx. */
const FEATURE_ICONS = [
  { value: "gem", label: "Gem — quality" },
  { value: "scale", label: "Scales — fair pricing" },
  { value: "truck", label: "Truck — delivery" },
  { value: "phone", label: "Phone — call us" },
  { value: "headphones", label: "Headphones — support" },
  { value: "coins", label: "Coins — value" },
  { value: "sparkles", label: "Sparkles — general" },
];

export function SettingsForm({ settings }: { settings: SettingsData }) {
  const [state, formAction] = useActionState(saveSettingsAction, initialState);

  return (
    <form action={formAction} className="space-y-6">
      <Panel title="The business">
        <div className="grid gap-5 sm:grid-cols-2">
          <Text
            name="businessName"
            label="Business name"
            defaultValue={settings.businessName}
            error={state.errors?.businessName}
            hint="Shown in the header, footer and emails."
            required
          />
          <Text
            name="city"
            label="City"
            defaultValue={settings.city}
            error={state.errors?.city}
          />
          <Text
            name="tagline"
            label="Tagline"
            defaultValue={settings.tagline}
            error={state.errors?.tagline}
          />
          <Text
            name="establishedYear"
            label="Year established"
            type="number"
            defaultValue={String(settings.establishedYear)}
            error={state.errors?.establishedYear}
          />
        </div>
      </Panel>

      <Panel
        title="Home page hero"
        description="The first thing anyone sees — the words and photographs at the top of the site."
      >
        <div className="space-y-5">
          <Text
            name="heroEyebrow"
            label="Small label above the headline"
            defaultValue={settings.hero.eyebrow}
            error={state.errors?.heroEyebrow}
          />
          <Text
            name="heroHeading"
            label="Headline"
            defaultValue={settings.hero.heading}
            error={state.errors?.heroHeading}
          />
          <TextArea
            name="heroSubhead"
            label="Supporting line"
            rows={2}
            defaultValue={settings.hero.subhead}
            error={state.errors?.heroSubhead}
          />

          <div className="border-t border-line pt-6">
            <p className="mb-1.5 text-xs uppercase tracking-wider text-slate">
              Hero photographs
            </p>
            <p className="mb-4 text-xs leading-relaxed text-slate">
              Add two or more and they fade slowly from one to the next. Tall
              (portrait) photographs suit this space best — a whole garment on a
              person works better than a close-up.
            </p>
            <ImageManager name="heroImages" initial={settings.hero.images} />
            {state.errors?.heroImages && (
              <p className="mt-2 text-xs text-danger">
                {state.errors.heroImages}
              </p>
            )}
          </div>
        </div>
      </Panel>

      <Panel
        title="Your story — short version"
        description="The band on the home page. The full story lives in the next panel."
      >
        <div className="space-y-5">
          <Text
            name="heritageHeading"
            label="Heading"
            defaultValue={settings.heritage.heading}
            error={state.errors?.heritageHeading}
          />

          <div>
            <p className="mb-1.5 text-xs uppercase tracking-wider text-slate">
              Photo
            </p>
            <ImageManager
              name="heritageImage"
              max={1}
              initial={
                settings.heritage.image ? [{ url: settings.heritage.image }] : []
              }
              hint="A picture of the shop, the workshop, or your father at work. Upload from your phone or computer, or paste a link."
            />
            {state.errors?.heritageImage && (
              <p className="mt-2 text-xs text-danger">
                {state.errors.heritageImage}
              </p>
            )}
          </div>
          <TextArea
            name="heritageBody"
            label="Short version (home page)"
            rows={6}
            defaultValue={settings.heritage.body}
            hint="Leave a blank line between paragraphs."
            error={state.errors?.heritageBody}
          />
          <Text
            name="heritageSignature"
            label="Sign-off"
            defaultValue={settings.heritage.signature}
            error={state.errors?.heritageSignature}
          />
        </div>
      </Panel>

      <Panel
        title="Our Story page"
        description="The long version, told chapter by chapter at /about."
      >
        <div className="space-y-5">
          <Text
            name="aboutHeading"
            label="Page heading"
            defaultValue={settings.aboutPage.heading}
            error={state.errors?.aboutHeading}
            hint="The title at the top of the page."
          />
          <TextArea
            name="aboutBody"
            label="Opening paragraph"
            rows={4}
            defaultValue={settings.aboutPage.body}
            hint="A few lines under the heading, before the chapters begin."
            error={state.errors?.aboutBody}
          />

          <div className="border-t border-line pt-6">
            <p className="mb-1.5 text-xs uppercase tracking-wider text-slate">
              Chapters
            </p>
            <p className="mb-4 text-xs leading-relaxed text-slate">
              Each chapter is a passage of the story, with an optional
              photograph beside it. Photographs alternate sides down the page on
              their own — you don&apos;t need to arrange that.
            </p>
            <RepeatableRows
              name="aboutChapters"
              addLabel="Add a chapter"
              emptyHint="No chapters yet — the page will show the opening paragraph on its own."
              initial={settings.aboutPage.chapters.map((chapter) => ({
                year: chapter.year,
                title: chapter.title,
                body: chapter.body,
                image: chapter.image ?? "",
              }))}
              fields={[
                {
                  name: "year",
                  label: "Label",
                  placeholder: "Chapter 1 · 2010",
                  hint: "The small gold line above the title. Optional.",
                },
                {
                  name: "title",
                  label: "Title",
                  placeholder: "The Leap of Faith",
                },
                {
                  name: "body",
                  label: "The passage",
                  type: "textarea",
                  rows: 7,
                  hint: "Leave a blank line between paragraphs.",
                },
                {
                  name: "image",
                  label: "Photograph (optional)",
                  type: "image",
                  fullWidth: true,
                  hint: "A tall photograph works best. Chapters without one run full width.",
                },
              ]}
            />
            {state.errors?.aboutChapters && (
              <p className="mt-2 text-xs text-danger">
                {state.errors.aboutChapters}
              </p>
            )}
          </div>

          <div className="border-t border-line pt-6 space-y-5">
            <TextArea
              name="aboutQuote"
              label="Closing quote"
              rows={3}
              defaultValue={settings.aboutPage.quote}
              hint="Set in large type at the end of the story. Leave empty to hide it."
              error={state.errors?.aboutQuote}
            />
            <Text
              name="aboutQuoteAuthor"
              label="Who said it"
              defaultValue={settings.aboutPage.quoteAuthor}
              placeholder="— The Sharma Family"
              error={state.errors?.aboutQuoteAuthor}
            />
          </div>
        </div>
      </Panel>

      <Panel
        title="Numbers strip"
        description="The band under the hero. Leave it empty to hide the section."
      >
        <RepeatableRows
          name="stats"
          addLabel="Add a number"
          emptyHint="Nothing here yet — the strip will be hidden on the home page."
          initial={settings.stats.map((stat) => ({
            value: stat.value,
            label: stat.label,
          }))}
          fields={[
            { name: "value", label: "Figure", placeholder: "40+" },
            {
              name: "label",
              label: "Caption",
              placeholder: "Winters in business",
            },
          ]}
        />
      </Panel>

      <Panel
        title="Why choose us"
        description="Four short promises shown with an icon."
      >
        <RepeatableRows
          name="features"
          addLabel="Add a promise"
          emptyHint="Nothing here yet — the section will be hidden."
          initial={settings.features.map((feature) => ({
            icon: feature.icon,
            title: feature.title,
            body: feature.body,
          }))}
          fields={[
            {
              name: "icon",
              label: "Icon",
              type: "select",
              options: FEATURE_ICONS,
            },
            {
              name: "title",
              label: "Title",
              placeholder: "Pure wool, honest weight",
            },
            {
              name: "body",
              label: "One or two lines",
              type: "textarea",
            },
          ]}
        />
      </Panel>

      <Panel
        title="Customer quotes"
        description="Real words from real customers carry more weight than anything you write yourself."
      >
        <RepeatableRows
          name="testimonials"
          addLabel="Add a quote"
          emptyHint="Nothing here yet — the section will be hidden."
          initial={settings.testimonials.map((testimonial) => ({
            quote: testimonial.quote,
            name: testimonial.name,
            city: testimonial.city ?? "",
          }))}
          fields={[
            { name: "quote", label: "What they said", type: "textarea" },
            { name: "name", label: "Their name", placeholder: "Rajesh M." },
            { name: "city", label: "City (optional)", placeholder: "Dehradun" },
          ]}
        />
      </Panel>

      <Panel title="Contact details">
        <div className="grid gap-5 sm:grid-cols-2">
          <Text
            name="phone"
            label="Phone"
            defaultValue={settings.contact.phone}
            error={state.errors?.phone}
          />
          <Text
            name="whatsapp"
            label="WhatsApp number"
            defaultValue={settings.contact.whatsapp}
            error={state.errors?.whatsapp}
          />
          <Text
            name="email"
            label="Email"
            type="email"
            defaultValue={settings.contact.email}
            error={state.errors?.email}
          />
          <Text
            name="hours"
            label="Opening hours"
            defaultValue={settings.contact.hours}
            error={state.errors?.hours}
          />
          <Text
            name="address"
            label="Shop address"
            defaultValue={settings.contact.address}
            error={state.errors?.address}
            className="sm:col-span-2"
          />
          <Text
            name="mapEmbedUrl"
            label="Google Maps embed URL"
            defaultValue={settings.contact.mapEmbedUrl}
            hint="Google Maps → Share → Embed a map → copy the src URL."
            error={state.errors?.mapEmbedUrl}
            className="sm:col-span-2"
          />
        </div>
      </Panel>

      <Panel title="Social links" description="Leave blank to hide the icon.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Text
            name="instagram"
            label="Instagram"
            defaultValue={settings.socials.instagram}
            error={state.errors?.instagram}
          />
          <Text
            name="facebook"
            label="Facebook"
            defaultValue={settings.socials.facebook}
            error={state.errors?.facebook}
          />
          <Text
            name="youtube"
            label="YouTube"
            defaultValue={settings.socials.youtube}
            error={state.errors?.youtube}
          />
        </div>
      </Panel>

      <Panel
        title="Delivery charges"
        description="Applied at checkout. Set the threshold to 0 to always charge the flat rate."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Text
            name="shippingFlatRate"
            label="Delivery charge (₹)"
            type="number"
            defaultValue={String(settings.shippingFlatRate)}
            error={state.errors?.shippingFlatRate}
          />
          <Text
            name="freeShippingAbove"
            label="Free delivery above (₹)"
            type="number"
            defaultValue={String(settings.freeShippingAbove)}
            error={state.errors?.freeShippingAbove}
          />
        </div>
      </Panel>

      {state.status === "success" && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" />
          {state.message} The shop updates immediately.
        </p>
      )}

      {state.status === "error" && (
        <p className="flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="size-4" />
          {state.message}
        </p>
      )}

      <SaveButton />
    </form>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <AdminButton type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save Settings"}
    </AdminButton>
  );
}

function Text({
  name,
  label,
  type = "text",
  defaultValue,
  placeholder,
  hint,
  error,
  required,
  className,
}: {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={name}
        className="mb-1.5 block text-xs uppercase tracking-wider text-slate"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="w-full border border-line bg-ink/60 px-3 py-2.5 text-sm text-ivory placeholder:text-slate/40 focus:border-gold focus:outline-none"
      />
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate">{hint}</p>
      )}
    </div>
  );
}

function TextArea({
  name,
  label,
  rows,
  defaultValue,
  hint,
  error,
}: {
  name: string;
  label: string;
  rows: number;
  defaultValue?: string;
  hint?: string;
  error?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-xs uppercase tracking-wider text-slate"
      >
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        className="w-full border border-line bg-ink/60 px-3 py-2.5 text-sm leading-relaxed text-ivory focus:border-gold focus:outline-none"
      />
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate">{hint}</p>
      )}
    </div>
  );
}
