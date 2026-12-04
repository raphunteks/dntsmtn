"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact" | "flexible";
          language?: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
const SCRIPT_ID = "cf-turnstile-script";

export function isTurnstileClientEnabled(): boolean {
  return Boolean(SITE_KEY);
}

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  resetSignal?: number;
  theme?: "light" | "dark";
}

export function TurnstileWidget({
  onVerify,
  onExpire,
  onError,
  resetSignal = 0,
  theme = "light",
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const callbacksRef = useRef({ onVerify, onExpire, onError });
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    callbacksRef.current = { onVerify, onExpire, onError };
  }, [onVerify, onExpire, onError]);

  useEffect(() => {
    if (!SITE_KEY || typeof window === "undefined") return;

    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }

      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme,
        size: "flexible",
        language: "id",
        callback: (token: string) => {
          setVerified(true);
          callbacksRef.current.onVerify(token);
        },
        "expired-callback": () => {
          setVerified(false);
          callbacksRef.current.onVerify("");
          callbacksRef.current.onExpire?.();
        },
        "error-callback": () => {
          setVerified(false);
          callbacksRef.current.onVerify("");
          callbacksRef.current.onError?.();
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", renderWidget);
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {}
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [theme]);

  useEffect(() => {
    if (!SITE_KEY || resetSignal === 0) return;
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {}
    }
    setVerified(false);
  }, [resetSignal]);

  if (!SITE_KEY) return null;

  return (
    <div
      style={{
        background: verified ? "#F0FDF4" : "#FAF8F5",
        border: verified ? "2px solid #16A34A" : "2px solid #1C2430",
        borderRadius: "14px",
        padding: "10px 12px",
        display: "grid",
        gap: "8px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "11.5px",
          fontWeight: 800,
          color: verified ? "#166534" : "#1C2430",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
          <ShieldCheck style={{ width: "14px", height: "14px", color: verified ? "#16A34A" : "#F38020" }} />
          Verifikasi Keamanan Cloudflare
        </span>
        {verified && (
          <span style={{ fontSize: "10.5px", background: "#DCFCE7", padding: "2px 7px", borderRadius: "999px" }}>
            Terverifikasi
          </span>
        )}
      </div>
      <div ref={containerRef} style={{ minHeight: "65px" }} />
    </div>
  );
}
