// components/Analytics.tsx
// Charge Google tag (GA4 + Google Ads) et capture les UTM.
// À placer une seule fois dans app/layout.tsx, dans <body>.
"use client";

import Script from "next/script";
import { useEffect } from "react";
import { GA_ID, GADS_ID } from "@/lib/analytics";
import { captureAttribution } from "@/lib/utm";

export default function Analytics() {
  useEffect(() => {
    captureAttribution();
  }, []);

  if (!GA_ID) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="gtag-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
          ${GADS_ID ? `gtag('config', '${GADS_ID}');` : ""}
        `}
      </Script>
    </>
  );
}
