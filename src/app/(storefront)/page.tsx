import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { StatsStrip } from "@/components/home/StatsStrip";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { Heritage } from "@/components/home/Heritage";
import { Features } from "@/components/home/Features";
import { Testimonials } from "@/components/home/Testimonials";
import { ContactBand } from "@/components/home/ContactBand";
import { LocalBusinessJsonLd } from "@/components/seo/StructuredData";
import { getCategories, getFeaturedProducts, getSiteSettings } from "@/lib/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: `${settings.businessName} — ${settings.tagline}`,
    description: settings.hero.subhead || settings.tagline,
  };
}

export default async function HomePage() {
  // One round trip instead of four sequential ones
  const [settings, products, categories] = await Promise.all([
    getSiteSettings(),
    getFeaturedProducts(6),
    getCategories(3),
  ]);

  return (
    <>
      <LocalBusinessJsonLd settings={settings} />
      <Hero settings={settings} />
      <StatsStrip settings={settings} />
      <FeaturedProducts products={products} />
      <CategoryTiles categories={categories} />
      <Heritage settings={settings} />
      <Features settings={settings} />
      <Testimonials testimonials={settings.testimonials} />
      <ContactBand settings={settings} />
    </>
  );
}
