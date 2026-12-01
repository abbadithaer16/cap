"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { container } from "@/components/ui";

interface Props {
  items: { label: string; href: string }[];
  labels: { menu: string; open: string; close: string };
}

/** Menu button and drop-down for phones and tablets (hidden on desktop). */
export function MobileMenu({ items, labels }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-md text-white lg:hidden"
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? labels.close : labels.open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
      </button>
      <div id={id} hidden={!open} className="absolute inset-x-0 top-full border-t border-white/10 bg-dark shadow-lg lg:hidden">
        <nav aria-label={labels.menu} className={`${container} py-2`}>
          <ul>
            {items.map((item) => (
              <li key={item.href} className="border-b border-white/10 last:border-0">
                <a href={item.href} className="flex min-h-13 items-center text-lg font-bold text-white" onClick={() => setOpen(false)}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
