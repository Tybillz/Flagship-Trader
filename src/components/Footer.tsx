import Link from "next/link";
import Image from "next/image";
import { WHATSAPP_CONTACTS } from "@/lib/whatsapp";

export function Footer() {
  return (
    <footer className="border-t border-blue-border-dark bg-navy text-blue-muted-dark">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo-ft.png"
                alt="Flagshiptrader"
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 object-contain"
              />
              <span
                className="text-[15px] tracking-tight text-blue-white"
                style={{ fontFamily: "var(--font-archivo), sans-serif", fontVariationSettings: '"wdth" 115' }}
              >
                <span className="font-bold">Flagship</span>
                <span className="font-normal text-blue-accent-light">trader</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-muted-dark">
              Algorithmic copytrading, custom MT5 engineering, and
              High-Water Mark 70/30 profit alignment with direct-broker capital
              isolation.
            </p>
            <div className="mt-4 flex flex-col gap-1.5 text-sm">
              {WHATSAPP_CONTACTS.map((contact) => (
                <a
                  key={contact.href}
                  href={contact.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit transition-colors hover:text-blue-accent-light"
                >
                  {contact.label}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-blue-white">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/systems" className="transition-colors hover:text-blue-accent-light">
                  Copytrading Strategies
                </Link>
              </li>
              <li>
                <Link href="/software" className="transition-colors hover:text-blue-accent-light">
                  EAs &amp; Indicators
                </Link>
              </li>
              <li>
                <Link href="/bot-studio" className="transition-colors hover:text-blue-accent-light">
                  Bot Studio
                </Link>
              </li>
              <li>
                <Link href="/member-area" className="transition-colors hover:text-blue-accent-light">
                  Member Area
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-blue-white">Structure</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/execution-flow" className="transition-colors hover:text-blue-accent-light">
                  Capital Isolation
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="transition-colors hover:text-blue-accent-light">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/pricing#calculator" className="transition-colors hover:text-blue-accent-light">
                  70/30 High-Water Mark
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-blue-accent-light">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-blue-border-dark pt-6 text-xs text-blue-subtle-dark sm:flex-row sm:items-center">
          <p>© 2026 Flagshiptrader. All rights reserved.</p>
          <p>
            Trading leveraged derivatives involves risk. Past performance does
            not guarantee future results.
          </p>
        </div>
      </div>
    </footer>
  );
}
