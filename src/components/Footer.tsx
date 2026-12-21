import Link from "next/link";
import Image from "next/image";

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-[#FAFAFA]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo-ft.png"
                alt="Flagshiptrader"
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-md object-contain"
              />
              <span className="text-[15px] tracking-tight">
                <span className="font-bold text-slate-900">Flagship</span>
                <span className="font-normal text-[#181a4a]">trader</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Institutional-grade algorithmic copytrading, custom MT4/MT5
              engineering, and High-Water Mark 70/30 profit alignment with
              direct-broker capital isolation.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/systems" className="hover:text-[#181a4a]">
                  Copytrading Strategies
                </Link>
              </li>
              <li>
                <Link href="/software" className="hover:text-[#181a4a]">
                  EAs &amp; Indicators
                </Link>
              </li>
              <li>
                <Link href="/bot-studio" className="hover:text-[#181a4a]">
                  Automation Lab
                </Link>
              </li>
              <li>
                <Link href="/member-area" className="hover:text-[#181a4a]">
                  Client Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Structure
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/execution-flow" className="hover:text-[#181a4a]">
                  Capital Isolation
                </Link>
              </li>
              <li>
                <Link href="/execution-flow#pricing" className="hover:text-[#181a4a]">
                  70/30 High-Water Mark
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#181a4a]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E5E7EB] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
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
