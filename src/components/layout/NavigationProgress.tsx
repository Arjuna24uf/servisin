"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Indikator progres tipis di tepi paling atas layar saat berpindah halaman.
 * Langsung muncul begitu link internal diklik sehingga klik selalu terasa responsif.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const [navigatingFrom, setNavigatingFrom] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const visible = navigatingFrom !== null && navigatingFrom === pathname;

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      const target = anchor.getAttribute("target");
      if (!href || target === "_blank" || href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:")) {
        return;
      }
      const nextPath = href.split("?")[0];
      if (nextPath === pathname) return;

      setNavigatingFrom(pathname);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => setNavigatingFrom(null), 8000);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-hidden
      className="no-print pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-teal/15"
    >
      <div className="h-full w-2/3 animate-[nav-slide_1s_ease-in-out_infinite] rounded-r-full bg-linear-to-r from-teal via-[#20b7a9] to-cta-orange" />
    </div>
  );
}
