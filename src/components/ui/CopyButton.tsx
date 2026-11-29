"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function CopyButton({
  text,
  label,
  toastText,
}: {
  text: string;
  label: string;
  toastText: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm w-fit"
      onClick={() => {
        void navigator.clipboard
          .writeText(text)
          .then(() => {
            setDone(true);
            toast.success(toastText);
            setTimeout(() => setDone(false), 2000);
          })
          .catch(() => toast.error("Couldn't copy. Select the text and copy it manually."));
      }}
    >
      {done ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
      {done ? "Copied" : label}
    </button>
  );
}
