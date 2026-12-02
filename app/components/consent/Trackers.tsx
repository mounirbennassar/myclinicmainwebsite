"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import type { Choice } from "@/app/lib/consent";

/*
 * Analytics and advertising tags, loaded only for the categories the visitor
 * granted (see app/lib/consent.ts). Before a choice, or after "Reject", none of
 * these scripts is requested, so none of their cookies is set.
 *
 * Google gets Consent Mode signals that match the choice, so an analytics-only
 * visitor never gets advertising cookies from gtag.js.
 */

const GA4 = "G-G0PQZ40KCR";
const ADS = "AW-18200624514";

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export default function Trackers({ choice }: { choice: Choice | null }) {
  const analytics = choice?.analytics === true;
  const marketing = choice?.marketing === true;
  const configured = useRef(new Set<string>());

  useEffect(() => {
    if (!analytics && !marketing) return;
    const w = window as GtagWindow;
    const state = {
      analytics_storage: analytics ? "granted" : "denied",
      ad_storage: marketing ? "granted" : "denied",
      ad_user_data: marketing ? "granted" : "denied",
      ad_personalization: marketing ? "granted" : "denied",
    };
    if (!w.gtag) {
      w.dataLayer = w.dataLayer || [];
      // gtag.js only reads the Arguments object, not an array.
      w.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
      w.gtag("consent", "default", state);
      w.gtag("js", new Date());
    } else {
      w.gtag("consent", "update", state);
    }
    if (analytics && !configured.current.has(GA4)) {
      w.gtag("config", GA4);
      configured.current.add(GA4);
    }
    if (marketing && !configured.current.has(ADS)) {
      w.gtag("config", ADS);
      configured.current.add(ADS);
    }
  }, [analytics, marketing]);

  return (
    <>
      {(analytics || marketing) && (
        <Script id="gtag-js" src={`https://www.googletagmanager.com/gtag/js?id=${analytics ? GA4 : ADS}`} strategy="afterInteractive" />
      )}

      {marketing && (
        <>
          {/* Meta (Facebook) Pixel */}
          <Script id="meta-pixel" strategy="afterInteractive">{`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '2233863943695272');
            fbq('track', 'PageView');
          `}</Script>

          {/* TikTok Pixel. lazyOnload keeps the secondary pixels off the critical path. */}
          <Script id="tiktok-pixel" strategy="lazyOnload">{`
            !function (w, d, t) {
              w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
              ttq.load('D1H2LVBC77U195PQP88G');
              ttq.page();
            }(window, document, 'ttq');
          `}</Script>

          {/* Snapchat Pixel */}
          <Script id="snap-pixel" strategy="lazyOnload">{`
            (function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function()
            {a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};
            a.queue=[];var s='script';r=t.createElement(s);r.async=!0;
            r.src=n;var u=t.getElementsByTagName(s)[0];
            u.parentNode.insertBefore(r,u);})(window,document,
            'https://sc-static.net/scevent.min.js');
            snaptr('init', '2a7506ac-af20-4e9b-a4d1-2139c291d41a', {});
            snaptr('track', 'PAGE_VIEW');
          `}</Script>

          {/* X (Twitter) Pixel */}
          <Script id="x-pixel" strategy="lazyOnload">{`
            !function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
            },s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
            a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
            twq('config','rbu47');
          `}</Script>

          {/* LinkedIn Insight Tag */}
          <Script id="linkedin-pixel" strategy="lazyOnload">{`
            _linkedin_partner_id = "9937545";
            window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
            window._linkedin_data_partner_ids.push(_linkedin_partner_id);
            (function(l) {
              if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])};
              window.lintrk.q=[]}
              var s = document.getElementsByTagName("script")[0];
              var b = document.createElement("script");
              b.type = "text/javascript";b.async = true;
              b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
              s.parentNode.insertBefore(b, s);
            })(window.lintrk);
          `}</Script>
        </>
      )}
    </>
  );
}
