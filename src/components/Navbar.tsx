"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/systems", label: "Systems" },
  { href: "/execution-flow", label: "Execution Flow" },
  { href: "/software", label: "Software" },
  { href: "/bot-studio", label: "Bot Studio" },
  { href: "/member-area", label: "Member Area" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#cfd3e7] bg-[#fbfbfb]/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 bg-transparent">
          <Image
            src="/logo-ft.png"
            alt="Flagshiptrader"
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0 bg-transparent object-contain"
          />
          <span className="text-[17px] tracking-tight">
            <span className="font-bold text-[#0e101c]">Flagship</span>
            <span className="font-normal text-[#181a4a]">trader</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md border px-3.5 py-2 text-sm font-medium motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:-translate-y-0.5 ${
                  active
                    ? "border-[#B8860B] bg-[#9A6F09] text-white ring-1 ring-[#B8860B] shadow-sm"
                    : "border-[#181a4a]/20 bg-[#181a4a] text-white hover:border-[#B8860B] hover:bg-[#B8860B] hover:text-white hover:shadow-[0_6px_16px_-6px_rgba(184,134,11,0.55)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/systems"
            className="rounded-md bg-[#B8860B] px-4 py-2 text-sm font-semibold text-white shadow-sm motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:-translate-y-0.5 hover:bg-[#9A6F09] hover:shadow-[0_6px_16px_-6px_rgba(184,134,11,0.6)]"
          >
            Start Copying
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-md border border-[#cfd3e7] p-2 text-[#4a5068] hover:border-[#181a4a]/60 hover:text-[#181a4a] md:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#cfd3e7] bg-[#fbfbfb] px-4 py-3 motion-safe:transition-all motion-safe:duration-200 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-md border px-3 py-2 text-sm font-medium motion-safe:transition-all motion-safe:duration-200 ${
                    active
                      ? "border-[#B8860B] bg-[#9A6F09] text-white"
                      : "border-[#181a4a]/15 bg-[#181a4a] text-white hover:border-[#B8860B] hover:bg-[#B8860B]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
