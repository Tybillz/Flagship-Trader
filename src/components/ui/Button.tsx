import React from "react";
import Link from "next/link";

type ButtonVariant = "gold" | "obsidian" | "outline" | "outlineDark";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  gold: "bg-blue-accent text-blue-white hover:bg-blue-accent-hover",
  obsidian: "bg-navy text-blue-white hover:bg-navy-surface",
  outline:
    "border border-navy/25 bg-transparent text-navy hover:border-navy hover:bg-blue-mist",
  outlineDark:
    "border border-blue-border-dark-hover bg-transparent text-blue-white hover:border-blue-accent-light hover:text-blue-accent-light",
};

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent disabled:cursor-not-allowed disabled:opacity-60";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  variant = "gold",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}

interface ButtonLinkProps
  extends React.ComponentPropsWithoutRef<typeof Link> {
  variant?: ButtonVariant;
}

export function ButtonLink({
  variant = "gold",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
