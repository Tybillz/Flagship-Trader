import React from "react";

interface SectionProps {
  id?: string;
  children: React.ReactNode;
  className?: string;
  bordered?: boolean;
}

export function Section({
  id,
  children,
  className = "",
  bordered = true,
}: SectionProps) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 bg-[#FFFDF8] py-12 lg:py-16 ${
        bordered ? "border-b border-[#E6E0D3]" : ""
      } ${className}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}
