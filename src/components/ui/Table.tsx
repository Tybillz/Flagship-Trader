import React from "react";

interface TableProps {
  children: React.ReactNode;
  minWidth?: string;
}

export function DataTable({ children, minWidth = "640px" }: TableProps) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table
        className="w-full border-collapse text-left text-sm"
        style={{ minWidth }}
      >
        {children}
      </table>
    </div>
  );
}
