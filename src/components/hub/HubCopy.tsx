"use client";

import { useState } from "react";
import { copyText } from "@/lib/copyNext";

export function CopyChip({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyText(value);
        if (!ok) return;
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      }}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[14px] border border-line bg-white px-3.5 py-2 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
          {label}
        </span>
        <span className="block truncate text-sm font-semibold text-ink">{value}</span>
      </span>
      <span className="shrink-0 text-xs font-bold text-bridge-link">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

export function HubField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export const hubInputClass =
  "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base text-ink";
