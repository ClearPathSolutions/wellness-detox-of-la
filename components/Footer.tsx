import Image from "next/image";
import Link from "next/link";
import { nav, site } from "@/lib/site";
import { editorialPolicyServed, EDITORIAL_POLICY_PATH } from "@/lib/editorial";
import { LEGAL_PATHS } from "@/lib/legal";
import {
  Button,
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "./ui";
import { CORRESPONDENCE_DISCLAIMER_ID, CORRESPONDENCE_DISCLAIMER_TITLE } from "./CorrespondenceDisclaimer";

const socials = [
  { label: "Facebook", href: site.social.facebook, Icon: FacebookIcon },
  { label: "Instagram", href: site.social.instagram, Icon: InstagramIcon },
  { label: "LinkedIn", href: site.social.linkedin, Icon: LinkedInIcon },
];

export function Footer() {
  return (
    <footer className="bg-ink text-white/70">
      {/* CTA band */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-[1600px] flex-col items-start gap-6 px-5 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-14">
          <div className="max-w-xl">
            <h2 className="t-h2 text-white">Your journey to wellness begins today</h2>
            <p className="mt-3 text-white/70">
              Reach out for a confidential conversation. Our admissions team is here 24/7 to answer
              your questions and help you take the next step.
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-col gap-3 sm:flex-row">
            <Button href={site.phoneHref} size="lg">
              <PhoneIcon width={18} height={18} />
              Call {site.phone}
            </Button>
            <Button href="/contact" variant="white" size="lg">
              Contact Us
            </Button>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="mx-auto grid max-w-[1600px] gap-10 px-5 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          {/* Official stacked lockup. Renders at h-16 (64px), which keeps the
              "DETOX OF LA" subline legible — it is not usable at the header's
              h-8/h-9, where that line would fall to ~4px. */}
          <Link href="/" aria-label={`${site.name} — home`} className="inline-block">
            <Image
              src="/images/logo-lockup-white.webp"
              alt={site.name}
              width={600}
              height={433}
              className="h-16 w-auto"
            />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            A licensed drug &amp; alcohol detox and residential treatment center providing safe,
            compassionate, evidence-based care in the Los Angeles area.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-white/60">
            Licensed by the California Department of Health Care Services · {site.license} · Expires{" "}
            {site.licenseExpires} ·{" "}
            <a href={site.licenseVerifyUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
              Verify on DHCS website
            </a>
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-rose hover:text-white"
              >
                <Icon width={17} height={17} />
                <span className="sr-only">{label}</span>
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-white">
            Explore
          </h3>
          <ul className="space-y-2.5 text-sm">
            {nav.map((n) => (
              <li key={n.label}>
                <Link href={n.href} className="transition-colors hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-white">
            Programs
          </h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/treatment/detox" className="hover:text-white">Detox</Link></li>
            <li><Link href="/treatment/residential" className="hover:text-white">Residential Inpatient</Link></li>
            <li><Link href="/treatment/dual-diagnosis" className="hover:text-white">Dual Diagnosis</Link></li>
            <li><Link href="/treatment/aftercare" className="hover:text-white">Aftercare</Link></li>
            <li><Link href="/blog" className="hover:text-white">Blog</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-white">
            Contact
          </h3>
          <ul className="space-y-3 text-sm">
            <li>
              <a href={site.phoneHref} className="flex items-start gap-2.5 hover:text-white" suppressHydrationWarning>
                <PhoneIcon width={16} height={16} className="mt-0.5 flex-shrink-0 text-rose-soft" />
                {site.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="flex items-start gap-2.5 hover:text-white">
                <MailIcon width={16} height={16} className="mt-0.5 flex-shrink-0 text-rose-soft" />
                {site.email}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPinIcon width={16} height={16} className="mt-0.5 flex-shrink-0 text-rose-soft" />
              <span>{site.address.street}<br />{site.address.city}, {site.address.state} {site.address.zip}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Correspondence disclaimer — one line of small print under the
          Contact column above (it qualifies the email address listed there);
          the full text is a section of the Terms of Service. */}
      <div className="mx-auto max-w-[1600px] px-5 pb-10 sm:px-6 lg:px-8">
        <p className="max-w-5xl border-t border-white/10 pt-6 text-xs leading-relaxed text-white/60">
          <Link href={`${LEGAL_PATHS.terms}#${CORRESPONDENCE_DISCLAIMER_ID}`} className="underline underline-offset-2 hover:text-white">
            {CORRESPONDENCE_DISCLAIMER_TITLE}
          </Link>
        </p>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-white/60 sm:flex-row sm:px-6 lg:px-8">
          {/* No year. Every page here is statically prerendered, so
              `new Date().getFullYear()` froze at build time and displayed the
              previous year from each January 1 until the next deploy. A year is
              not required for copyright to hold, and omitting it is the only
              option that cannot render something false. */}
          <p>© {site.name}. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href={LEGAL_PATHS.privacy} className="hover:text-white">Privacy Policy</Link>
            <Link href={LEGAL_PATHS.npp} className="hover:text-white">Notice of Privacy Practices</Link>
            <Link href={LEGAL_PATHS.sms} className="hover:text-white">SMS Terms</Link>
            {/* Withheld until signed off — see lib/editorial.ts. */}
            {editorialPolicyServed && (
              <Link href={EDITORIAL_POLICY_PATH} className="hover:text-white">Editorial Policy</Link>
            )}
            <Link href={LEGAL_PATHS.terms} className="hover:text-white">Terms of Service</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
