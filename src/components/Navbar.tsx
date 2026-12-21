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

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1.5 text-sm font-medium motion-safe:transition-colors motion-safe:duration-200 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:origin-left after:bg-[#B8860B] after:motion-safe:transition-transform after:motion-safe:duration-200 ${
                  active
                    ? "text-[#14171f] after:scale-x-100"
                    : "text-[#5a6070] hover:text-[#14171f] after:scale-x-0 hover:after:scale-x-100"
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
            className="rounded-lg bg-gradient-to-br from-[#B8860B] to-[#966b06] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(150,107,6,0.65)] motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 hover:brightness-105"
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
        <div className="border-t border-[#e2dac9] bg-[#faf8f4] px-4 py-3 motion-safe:transition-all motion-safe:duration-200 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium motion-safe:transition-colors motion-safe:duration-200 ${
                    active
                      ? "bg-[#f5efe2] text-[#966b06]"
                      : "text-[#5a6070] hover:bg-[#f5efe2] hover:text-[#14171f]"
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
