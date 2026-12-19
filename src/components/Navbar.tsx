"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/strategies", label: "Systems" },
  { href: "/how-it-works", label: "Execution Flow" },
  { href: "/products", label: "Software" },
  { href: "/automation-lab", label: "Bot Studio" },
  { href: "/pricing", label: "Plans & Rates" },
  { href: "/portal", label: "Member Area" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#5A222C] bg-[#2B0A10]/95 backdrop-blur">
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
            <span className="font-bold text-white">Flagship</span>
            <span className="font-normal text-[#D4AF37]">trader</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#D4AF37]/15 text-[#D4AF37] ring-1 ring-inset ring-[#D4AF37]/40"
                    : "text-[#E5D3D6] hover:bg-[#3A1118] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/strategies"
            className="rounded-md bg-[#D4AF37] px-4 py-2 text-sm font-semibold text-[#2B0A10] shadow-sm transition hover:bg-[#E5C158]"
          >
            Start Copying
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-md border border-[#5A222C] p-2 text-[#E5D3D6] hover:border-[#D4AF37]/60 hover:text-white md:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#5A222C] bg-[#2B0A10] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-[#D4AF37]/15 text-[#D4AF37]"
                      : "text-[#E5D3D6] hover:bg-[#3A1118] hover:text-white"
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
