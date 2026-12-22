import React from "react";

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  helper?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  helper,
  children,
  className = "",
}: FormFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-[#0D0F14]"
      >
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {helper && <p className="mt-1.5 text-xs text-[#525763]">{helper}</p>}
    </div>
  );
}

const CONTROL_BASE =
  "w-full rounded-md border border-[#C9C1B0] bg-[#FFFDF8] px-3.5 py-2.5 text-sm text-[#0D0F14] placeholder:text-[#787266] transition-colors focus-visible:border-[#9A6F09] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#C59B27]";

export function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROL_BASE} ${className}`} {...props} />;
}

export function Select({
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${CONTROL_BASE} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${CONTROL_BASE} ${className}`} {...props} />;
}
