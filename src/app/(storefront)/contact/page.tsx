import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactBand } from "@/components/home/ContactBand";
import { getSiteSettings } from "@/lib/queries";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Contact Us",
    description: `Visit, call or write to ${settings.businessName}.`,
  };
}

export default async function ContactPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        eyebrow="Get In Touch"
        heading="We would like to hear from you"
        body="Call the shop, send a message on WhatsApp, or leave a note below and we will get back to you."
      />

      {/* Same section as the home page — one implementation, one look */}
      <ContactBand settings={settings} />
    </>
  );
}
