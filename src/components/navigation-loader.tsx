"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PaddockOverlay } from "@/components/paddock-loader";

export function NavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setPending(false);
    setVisible(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!pending) {
      if (timeout.current) clearTimeout(timeout.current);
      setVisible(false);
      return;
    }
    timeout.current = setTimeout(() => setVisible(true), 180);
    const failsafe = setTimeout(() => {
      setPending(false);
      setVisible(false);
    }, 15000);
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
      clearTimeout(failsafe);
    };
  }, [pending]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const next = new URL(anchor.href, window.location.href);
      if (next.origin !== window.location.origin) return;
      if (next.pathname === window.location.pathname && next.search === window.location.search) return;
      setPending(true);
    };

    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement | null;
      if (!form || form.target === "_blank") return;
      const method = (form.getAttribute("method") ?? "get").toLowerCase();
      if (method !== "get") return;
      setPending(true);
    };

    const clear = () => {
      setPending(false);
      setVisible(false);
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("pageshow", clear);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("pageshow", clear);
    };
  }, []);

  return visible ? <PaddockOverlay label="Pit crew preparing data" detail="Loading the next view…" /> : null;
}
