"use client";

import * as React from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import {
  extractSafeOutboundInfo,
  GA_MEASUREMENT_ID,
  isAnalyticsEnabled,
  markGtagConfigReady,
  sanitizeAnalyticsPath,
  trackOutboundLinkClick,
  trackPageView,
} from "@/lib/analytics/ga4";

function subscribeNoop() {
  return () => {};
}

function getServerSnapshot() {
  return false;
}

function RoutePageViewTracker({ scriptReady }: { scriptReady: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedPathRef = React.useRef<string | null>(null);

  const searchString = searchParams.toString();

  React.useEffect(() => {
    if (!scriptReady || !isAnalyticsEnabled()) return;

    const normalizedPath = sanitizeAnalyticsPath(pathname, searchString);
    if (lastTrackedPathRef.current === normalizedPath) return;

    if (trackPageView(pathname, searchString)) {
      lastTrackedPathRef.current = normalizedPath;
    }
  }, [pathname, searchString, scriptReady]);

  return null;
}

export function GoogleAnalytics() {
  const enabled = React.useSyncExternalStore(
    subscribeNoop,
    isAnalyticsEnabled,
    getServerSnapshot
  );
  const [scriptReady, setScriptReady] = React.useState(false);

  const handleInitReady = React.useCallback(() => {
    markGtagConfigReady();
    setScriptReady(true);
  }, []);

  React.useEffect(() => {
    if (!enabled) return;

    function handleDocumentClick(e: MouseEvent) {
      try {
        const target = e.target as Element | null;
        const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
        if (!anchor) return;
        const info = extractSafeOutboundInfo(anchor.getAttribute("href"));
        if (!info) return;
        trackOutboundLinkClick(info);
      } catch {
        // Never disrupt user navigation
      }
    }

    document.addEventListener("click", handleDocumentClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleDocumentClick, { capture: true });
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <Script
        id="ga4-gtag-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
          GA_MEASUREMENT_ID
        )}`}
        strategy="afterInteractive"
      />
      <Script
        id="ga4-gtag-init"
        strategy="afterInteractive"
        onReady={handleInitReady}
      >
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = window.gtag || gtag;
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}', { send_page_view: false });
        `}
      </Script>
      <React.Suspense fallback={null}>
        <RoutePageViewTracker scriptReady={scriptReady} />
      </React.Suspense>
    </>
  );
}
