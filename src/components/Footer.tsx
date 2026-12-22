import Link from "next/link";
import Image from "next/image";

export function Footer() {
  return (
    <footer className="border-t border-[#242833] bg-[#0D0F14] text-[#A3A9B8]">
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
                className="text-[15px] tracking-tight text-[#FFFDF8]"
                style={{ fontFamily: "var(--font-archivo), sans-serif", fontVariationSettings: '"wdth" 115' }}
              >
                <span className="font-bold">Flagship</span>
                <span className="font-normal text-[#C59B27]">trader</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A3A9B8]">
              Algorithmic copytrading, custom MT4/MT5 engineering, and
              High-Water Mark 70/30 profit alignment with direct-broker capital
              isolation.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FFFDF8]">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/systems" className="transition-colors hover:text-[#C59B27]">
                  Copytrading Strategies
                </Link>
              </li>
              <li>
                <Link href="/software" className="transition-colors hover:text-[#C59B27]">
                  EAs &amp; Indicators
                </Link>
              </li>
              <li>
                <Link href="/bot-studio" className="transition-colors hover:text-[#C59B27]">
                  Bot Studio
                </Link>
              </li>
              <li>
                <Link href="/member-area" className="transition-colors hover:text-[#C59B27]">
                  Member Area
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FFFDF8]">Structure</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/execution-flow" className="transition-colors hover:text-[#C59B27]">
                  Capital Isolation
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="transition-colors hover:text-[#C59B27]">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/pricing#calculator" className="transition-colors hover:text-[#C59B27]">
                  70/30 High-Water Mark
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-[#C59B27]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#242833] pt-6 text-xs text-[#7D8496] sm:flex-row sm:items-center">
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
