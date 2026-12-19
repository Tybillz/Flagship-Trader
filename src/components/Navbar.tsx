"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/strategies", label: "Strategies" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/products", label: "Products" },
  { href: "/automation-lab", label: "Automation Lab" },
  { href: "/pricing", label: "Pricing" },
  { href: "/portal", label: "Portal" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo-ft.png"
            alt="Flagshiptrader"
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0 rounded-md object-contain"
          />
          <span className="text-[17px] tracking-tight">
            <span className="font-bold text-slate-900">Flagship</span>
            <span className="font-normal text-[#B8860B]">trader</span>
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
                    ? "bg-[#D4AF37]/10 text-[#B8860B] ring-1 ring-inset ring-[#D4AF37]/40"
                    : "text-slate-600 hover:bg-[#FAFAFA] hover:text-slate-900"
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
            className="rounded-md bg-[#B8860B] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#9A6F09]"
          >
            Start Copying
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-md border border-[#E5E7EB] p-2 text-slate-700 md:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#E5E7EB] bg-white px-4 py-3 md:hidden">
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
                      ? "bg-[#D4AF37]/10 text-[#B8860B]"
                      : "text-slate-700 hover:bg-[#FAFAFA]"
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
