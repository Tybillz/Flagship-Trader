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
      className={`scroll-mt-24 bg-blue-white py-12 lg:py-16 ${
        bordered ? "border-b border-blue-border-light" : ""
      } ${className}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}
