import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EnquiryForm } from "./EnquiryForm";
import type { SettingsData } from "@/lib/queries";

export function ContactBand({ settings }: { settings: SettingsData }) {
  const { contact } = settings;

  return (
    <section
      id="contact"
      // scroll-mt keeps the fixed header off the heading when jumped to by hash
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-line py-28 sm:py-36"
    >
      {/* The hero's windowpane check, mirrored into the opposite corner so the
          texture bookends the page rather than appearing once and looking
          accidental. */}
      <div
        aria-hidden
        className="weave absolute inset-0 -z-10 [--weave-x:86%] [--weave-y:82%]"
      />

      <Container size="wide">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading
              eyebrow="Come See Us"
              heading="Visit the shop, or send a message"
              body="We answer the phone ourselves. If it is easier to write, leave a note and we will call you back."
            />

            <Reveal delay={0.3}>
              <ul className="mt-12 space-y-6">
                {contact.address && (
                  <ContactRow icon={<MapPin className="size-4" />} label="Address">
                    {contact.address}
                  </ContactRow>
                )}
                {contact.phone && (
                  <ContactRow icon={<Phone className="size-4" />} label="Phone">
                    <a
                      href={`tel:${contact.phone.replace(/\s/g, "")}`}
                      className="transition-colors hover:text-gold"
                    >
                      {contact.phone}
                    </a>
                  </ContactRow>
                )}
                {contact.whatsapp && (
                  <ContactRow
                    icon={<MessageCircle className="size-4" />}
                    label="WhatsApp"
                  >
                    <a
                      href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-gold"
                    >
                      {contact.whatsapp}
                    </a>
                  </ContactRow>
                )}
                {contact.email && (
                  <ContactRow icon={<Mail className="size-4" />} label="Email">
                    <a
                      href={`mailto:${contact.email}`}
                      className="transition-colors hover:text-gold"
                    >
                      {contact.email}
                    </a>
                  </ContactRow>
                )}
                {contact.hours && (
                  <ContactRow icon={<Clock className="size-4" />} label="Hours">
                    {contact.hours}
                  </ContactRow>
                )}
              </ul>
            </Reveal>

            {contact.mapEmbedUrl && (
              <Reveal delay={0.36}>
                <div className="mt-10 aspect-video overflow-hidden border border-line">
                  <iframe
                    src={contact.mapEmbedUrl}
                    title="Our location"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="size-full grayscale-[0.4]"
                  />
                </div>
              </Reveal>
            )}
          </div>

          <Reveal delay={0.15}>
            <div className="border border-line bg-surface/40 p-8 sm:p-10">
              <h3 className="font-display text-2xl text-ivory">Send an enquiry</h3>
              <div className="rule-gold mt-5 mb-8" />
              <EnquiryForm />
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function ContactRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center border border-line text-gold/70">
        {icon}
      </span>
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-slate/70">
          {label}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ivory/85">{children}</p>
      </div>
    </li>
  );
}
