"use client";

import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** رابط كامل (بالدومين الحالي) لمسار داخلي، مع زرار نسخ. */
export function CopyLink({ path, label }: { path: string; label: string }) {
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const url = `${origin}${path}`;

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <code dir="ltr" className="rounded bg-current/5 px-2 py-0.5 text-sm" data-testid="invite-link">
        {url}
      </code>
      <button
        type="button"
        aria-label={label}
        className="text-sm text-primary underline underline-offset-4"
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(() => setCopied(true));
        }}
      >
        {copied ? "تم النسخ" : "نسخ"}
      </button>
    </span>
  );
}
