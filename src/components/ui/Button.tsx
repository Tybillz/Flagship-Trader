import React from "react";
import Link from "next/link";

type ButtonVariant = "gold" | "obsidian" | "outline" | "outlineDark";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  gold: "bg-[#C59B27] text-[#0D0F14] hover:bg-[#b58d22]",
  obsidian: "bg-[#0D0F14] text-[#FFFDF8] hover:bg-[#1E222E]",
  outline:
    "border border-[#0D0F14]/25 bg-transparent text-[#0D0F14] hover:border-[#0D0F14] hover:bg-[#F5F0E4]",
  outlineDark:
    "border border-[#343A4A] bg-transparent text-[#FFFDF8] hover:border-[#C59B27] hover:text-[#C59B27]",
};

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27] disabled:cursor-not-allowed disabled:opacity-60";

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
