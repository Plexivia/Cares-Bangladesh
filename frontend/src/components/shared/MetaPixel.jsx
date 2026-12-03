'use client';

import React, { useEffect, useRef } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import siteConfig from '@/data/siteConfig.json';
import { normalizeMetaPixelId, trackMetaPageView } from '@/lib/metaPixel';

const FBQ_WAIT_INTERVAL_MS = 150;
const FBQ_WAIT_ATTEMPTS = 40;

// Runs a callback once the fbq queue stub is available on window
const whenFbqReady = (callback) => {
  if (typeof window === 'undefined') return () => {};
  if (typeof window.fbq === 'function') {
    callback();
    return () => {};
  }
  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    if (typeof window.fbq === 'function') {
      clearInterval(timer);
      callback();
      return;
    }
    if (attempts >= FBQ_WAIT_ATTEMPTS) clearInterval(timer);
  }, FBQ_WAIT_INTERVAL_MS);
  return () => clearInterval(timer);
};

// Loads Meta Pixel script and sends deduplicated PageView events on load and route changes
const MetaPixel = ({ pixelId, events = {} }) => {
  const pathname = usePathname();
  const resolvedPixelId = normalizeMetaPixelId(
    pixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID || siteConfig.metaPixelId || ''
  );
  const pageViewEnabled = events.pageView !== false;
  const lastTrackedKeyRef = useRef('');

  useEffect(() => {
    if (!resolvedPixelId || !pathname || !pageViewEnabled) return;
    const key = pathname;
    if (lastTrackedKeyRef.current === key) return;
    lastTrackedKeyRef.current = key;
    return whenFbqReady(() => {
      trackMetaPageView();
    });
  }, [pathname, resolvedPixelId, pageViewEnabled]);

  if (!resolvedPixelId) return null;

  // PageView is intentionally not fired here: it is sent from the effect above with a shared
  // event_id so the browser pixel and the Conversions API event are deduplicated by Meta.
  const bootstrapScript = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${resolvedPixelId}');`;

  return (
    <>
      <Script
        id="meta-pixel-base"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: bootstrapScript }}
      />
      <noscript>
        <img
          height="1"
          width="1"
          style={{ display: 'none' }}
          src={`https://www.facebook.com/tr?id=${resolvedPixelId}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
};

export default MetaPixel;
