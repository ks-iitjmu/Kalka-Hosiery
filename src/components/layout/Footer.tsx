import Link from "next/link";
import { Heart, Mail, MapPin, Phone } from "lucide-react";
import { Container } from "@/components/ui/Container";
import {
  FacebookIcon,
  InstagramIcon,
  YoutubeIcon,
} from "@/components/ui/SocialIcons";
import type { SettingsData } from "@/lib/queries";

export function Footer({ settings }: { settings: SettingsData }) {
  const { contact, socials } = settings;
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-gold/25 bg-surface/30">
      <Container size="wide" className="py-16 sm:py-20">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div className="lg:pr-8">
            <p className="font-display text-2xl text-ivory">
              {settings.businessName}
            </p>
            <div className="rule-gold mt-5" />
            <p className="mt-5 text-sm leading-relaxed text-slate">
              {settings.tagline}
            </p>
            {settings.establishedYear > 0 && (
              <p className="mt-4 text-[11px] uppercase tracking-[0.22em] text-slate/70">
                Established {settings.establishedYear}
              </p>
            )}
          </div>

          <FooterColumn
            title="Shop"
            links={[
              { href: "/products", label: "All products" },
              { href: "/about", label: "Our story" },
              { href: "/contact", label: "Contact us" },
            ]}
          />

          <FooterColumn
            title="Account"
            links={[
              { href: "/account", label: "My account" },
              { href: "/account/orders", label: "My orders" },
              { href: "/cart", label: "Cart" },
              { href: "/login", label: "Sign in" },
            ]}
          />

          <div>
            <h3 className="eyebrow">Visit us</h3>
            <ul className="mt-6 space-y-4 text-sm text-slate">
              {contact.address && (
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-gold/70" />
                  <span className="leading-relaxed">{contact.address}</span>
                </li>
              )}
              {contact.phone && (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-4 shrink-0 text-gold/70" />
                  <a
                    href={`tel:${contact.phone.replace(/\s/g, "")}`}
                    className="transition-colors hover:text-gold"
                  >
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li className="flex gap-3">
                  <Mail className="mt-0.5 size-4 shrink-0 text-gold/70" />
                  <a
                    href={`mailto:${contact.email}`}
                    className="transition-colors hover:text-gold"
                  >
                    {contact.email}
                  </a>
                </li>
              )}
            </ul>

            {(socials.instagram || socials.facebook || socials.youtube) && (
              <div className="mt-7 flex gap-3">
                {socials.instagram && (
                  <SocialLink href={socials.instagram} label="Instagram">
                    <InstagramIcon className="size-4" />
                  </SocialLink>
                )}
                {socials.facebook && (
                  <SocialLink href={socials.facebook} label="Facebook">
                    <FacebookIcon className="size-4" />
                  </SocialLink>
                )}
                {socials.youtube && (
                  <SocialLink href={socials.youtube} label="YouTube">
                    <YoutubeIcon className="size-4" />
                  </SocialLink>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-line pt-8 text-xs text-slate/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.businessName}. All rights reserved.
          </p>
          {contact.hours && <p>{contact.hours}</p>}
        </div>

        {/* Builder's credit — the last line on the page, in gold so it reads as
            a signature rather than another footer link. */}
        <p className="mt-8 flex items-center justify-center gap-1.5 text-[11px] tracking-[0.14em] text-gold/60">
          Made with
          <Heart
            aria-label="love"
            className="size-3 fill-gold/70 text-gold/70"
          />
          by
          <a
            href="https://www.linkedin.com/in/ksiitjmu/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold underline decoration-gold/30 underline-offset-4 transition-colors duration-300 hover:decoration-gold"
          >
            Kunal Sharma
          </a>
        </p>
      </Container>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h3 className="eyebrow">{title}</h3>
      <ul className="mt-6 space-y-3.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-sm text-slate transition-colors duration-300 hover:text-gold"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex size-9 items-center justify-center border border-line text-slate transition-colors duration-300 hover:border-gold/50 hover:text-gold"
    >
      {children}
    </a>
  );
}
