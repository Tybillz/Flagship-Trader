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
  { href: "/pricing", label: "Pricing" },
  { href: "/software", label: "Software" },
  { href: "/bot-studio", label: "Bot Studio" },
  { href: "/member-area", label: "Member Area" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-blue-border-dark bg-navy/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo-ft.png"
            alt="Flagshiptrader"
            width={34}
            height={34}
            priority
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span
            className="text-[17px] tracking-tight text-blue-white"
            style={{ fontFamily: "var(--font-archivo), sans-serif", fontVariationSettings: '"wdth" 115' }}
          >
            <span className="font-bold">Flagship</span>
            <span className="font-normal text-blue-accent-light">trader</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-4 md:flex lg:gap-6">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative whitespace-nowrap py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent-light ${
                  active
                    ? "text-blue-white after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-blue-accent"
                    : "text-blue-muted-dark hover:text-blue-white"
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
            className="rounded-md bg-blue-accent px-4 py-2 text-sm font-semibold text-blue-white transition-colors hover:bg-blue-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent-light"
          >
            Start Copying
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-md border border-blue-border-dark p-2 text-blue-white hover:border-blue-accent-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent-light md:hidden"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-blue-border-dark bg-navy px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-navy-surface text-blue-accent-light"
                      : "text-blue-muted-dark hover:bg-navy-surface hover:text-blue-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/systems"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-md bg-blue-accent px-3 py-2 text-center text-sm font-semibold text-blue-white hover:bg-blue-accent-hover"
            >
              Start Copying
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
