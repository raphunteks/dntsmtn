"use client";

import { useEffect } from "react";

// Top-level client module initialization (runs before component mount)
if (typeof window !== "undefined") {
  // 1. Intercept extension attribute injection (Bitdefender, Urban VPN, etc.)
  try {
    const origSetAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name: string, value: string) {
      if (
        name.startsWith("bis_") ||
        name.startsWith("__processed_") ||
        name === "cz-shortcut-listen" ||
        name === "fdprocessedid"
      ) {
        return;
      }
      return origSetAttribute.call(this, name, value);
    };
  } catch {}

  // 2. Active MutationObserver to immediately scrub extension attributes
  try {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "attributes") {
          const attr = mutation.attributeName;
          if (
            attr &&
            (attr.startsWith("bis_") ||
              attr.startsWith("__processed_") ||
              attr === "cz-shortcut-listen" ||
              attr === "fdprocessedid")
          ) {
            try {
              (mutation.target as Element).removeAttribute(attr);
            } catch {}
          }
        }
      }
    });

    if (document.documentElement) {
      observer.observe(document.documentElement, {
        attributes: true,
        subtree: true,
        attributeFilter: [
          "bis_skin_checked",
          "bis_register",
          "cz-shortcut-listen",
          "fdprocessedid",
        ],
      });
    }
  } catch {}

  // 3. Filter React 19 / Next.js extension hydration mismatch noise across ALL arguments
  try {
    const origError = console.error;
    console.error = function (...args: unknown[]) {
      const fullMsg = args
        .map((a) => {
          try {
            return typeof a === "object" ? JSON.stringify(a) : String(a);
          } catch {
            return String(a);
          }
        })
        .join(" ");

      if (
        fullMsg.includes("Encountered a script tag while rendering React component") ||
        fullMsg.includes("bis_skin_checked") ||
        fullMsg.includes("bis_register") ||
        fullMsg.includes("__processed_") ||
        fullMsg.includes("cz-shortcut-listen") ||
        fullMsg.includes("fdprocessedid") ||
        (fullMsg.includes("Hydration failed") &&
          (fullMsg.includes("tbtn") || fullMsg.includes("masuk") || fullMsg.includes("bis_") || fullMsg.includes("LinkComponent"))) ||
        (fullMsg.includes("hydration") &&
          (fullMsg.includes("__next_metadata_boundary__") ||
            fullMsg.includes("bis_skin_checked") ||
            fullMsg.includes("bis_register")))
      ) {
        return;
      }
      origError.apply(console, args);
    };
  } catch {}

  // 4. Suppress global error events triggered by extension hydration mismatch
  try {
    window.addEventListener(
      "error",
      (event) => {
        const msg = event?.message || "";
        if (
          msg.includes("bis_skin_checked") ||
          msg.includes("bis_register") ||
          msg.includes("Encountered a script tag")
        ) {
          event.stopImmediatePropagation();
          event.preventDefault();
        }
      },
      true
    );
  } catch {}
}

export function HydrationCleaner() {
  useEffect(() => {
    // 1. Sync theme from sessionStorage if any
    try {
      const saved =
        sessionStorage.getItem("olm.theme") ||
        (window.location.hash.match(/(?:^|[#&?])(light|dark)\b/) || [])[1];
      if (saved && (saved === "dark" || saved === "light")) {
        document.documentElement.dataset.theme = saved;
      }
    } catch {}

    // 2. Clean any extension attributes already on DOM nodes
    try {
      const nodes = document.querySelectorAll(
        "[bis_skin_checked], [bis_register], [cz-shortcut-listen], [fdprocessedid]"
      );
      nodes.forEach((el) => {
        el.removeAttribute("bis_skin_checked");
        el.removeAttribute("bis_register");
        el.removeAttribute("cz-shortcut-listen");
        el.removeAttribute("fdprocessedid");
      });
    } catch {}
  }, []);

  return null;
}
