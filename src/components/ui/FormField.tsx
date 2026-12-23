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
        className="block text-sm font-medium text-navy"
      >
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {helper && <p className="mt-1.5 text-xs text-blue-muted-light">{helper}</p>}
    </div>
  );
}

const CONTROL_BASE =
  "w-full rounded-md border border-[#C6D1E6] bg-blue-white px-3.5 py-2.5 text-sm text-navy placeholder:text-[#64748B] transition-colors focus-visible:border-blue-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-accent";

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
