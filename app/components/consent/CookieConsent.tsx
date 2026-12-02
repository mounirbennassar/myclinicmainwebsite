"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLang } from "@/app/i18n/context";
import { onOpenCookieSettings, readConsent, saveConsent, subscribeConsent, sweepDeclined, type Choice } from "@/app/lib/consent";
import Trackers from "./Trackers";
import { POLICY_HREF, banner, categories, centre } from "./copy";
import "./consent.css";

/** Staff screens: no banner there (the tags still follow whatever the visitor chose). */
const NO_BANNER = /^\/(dashboard|login)(\/|$)/;
/** How long after the page has loaded the banner slides in. */
const SHOW_AFTER_MS = 900;

const ALL: Choice = { analytics: true, marketing: true };
const NONE: Choice = { analytics: false, marketing: false };

function CookieGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.4A9 9 0 1 1 11.6 3a3 3 0 0 0 3.5 3.5 3 3 0 0 0 3.5 3.5 3 3 0 0 0 2.4 2.4Z" />
      <circle cx="8.6" cy="10.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.6" cy="15.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="9.2" cy="15.6" r="1" fill="currentColor" stroke="none" />
      <circle cx="12.4" cy="11.6" r=".7" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="mc-cc-switch" onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

export default function CookieConsent() {
  const { lang } = useLang();
  const ar = lang === "ar";
  const t = (s: { en: string; ar: string }) => (ar ? s.ar : s.en);
  const path = usePathname() || "/";
  const choice = useSyncExternalStore(subscribeConsent, readConsent, () => null);

  useEffect(sweepDeclined, []);

  // The banner waits for the page to finish loading, then slides in.
  const [armed, setArmed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => (timer = setTimeout(() => setArmed(true), SHOW_AFTER_MS));
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", arm);
    };
  }, []);

  // Preference centre.
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Choice>(NONE);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  const openCentre = useCallback(() => {
    opener.current = document.activeElement;
    setDraft(readConsent() ?? NONE);
    setOpen(true);
  }, []);
  useEffect(() => onOpenCookieSettings(openCentre), [openCentre]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      const f = panel.current.querySelectorAll<HTMLElement>("button, a[href]");
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      document.removeEventListener("keydown", onKey);
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open]);

  const decide = (next: Choice) => {
    if (open) {
      setOpen(false);
      saveConsent(next);
      return;
    }
    // From the banner: let it slide away before it unmounts.
    setLeaving(true);
    setTimeout(() => saveConsent(next), 260);
  };

  const showBanner = armed && choice === null && !NO_BANNER.test(path) && !open;

  // On phones the banner spans the width, so the floating call/WhatsApp buttons
  // (.mc-fab) lift above it instead of hiding behind it (consent.css).
  const bannerRef = useRef<HTMLElement>(null);
  const lifted = showBanner && !leaving;
  useEffect(() => {
    const root = document.documentElement;
    const el = bannerRef.current;
    if (!lifted || !el) return;
    const ro = new ResizeObserver(() => root.style.setProperty("--mc-cc-h", `${el.offsetHeight + 12}px`));
    ro.observe(el);
    root.setAttribute("data-cc-banner", "");
    return () => {
      ro.disconnect();
      root.removeAttribute("data-cc-banner");
    };
  }, [lifted]);

  return (
    <>
      <Trackers choice={choice} />

      {showBanner && (
        <section
          ref={bannerRef}
          className={`mc-cc-banner ${leaving ? "is-leaving" : ""}`}
          role="region"
          aria-label={t(banner.label)}
          dir={ar ? "rtl" : "ltr"}
        >
          <div className="mc-cc-row">
            <span className="mc-cc-icon">
              <CookieGlyph />
            </span>
            <p className="mc-cc-text">
              {t(banner.body)}{" "}
              <Link href={POLICY_HREF} className="mc-cc-link">
                {t(banner.policy)}
              </Link>
            </p>
          </div>
          <div className="mc-cc-actions">
            <button type="button" className="mc-cc-ghost" onClick={openCentre}>
              {t(banner.settings)}
            </button>
            <span className="mc-cc-pair">
              <button type="button" className="mc-cc-btn is-outline" onClick={() => decide(NONE)}>
                {t(banner.reject)}
              </button>
              <button type="button" className="mc-cc-btn is-solid" onClick={() => decide(ALL)}>
                {t(banner.accept)}
              </button>
            </span>
          </div>
        </section>
      )}

      {open && (
        <div className="mc-cc-overlay" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)} dir={ar ? "rtl" : "ltr"}>
          <div className="mc-cc-panel" role="dialog" aria-modal="true" aria-labelledby="mc-cc-title" ref={panel}>
            <header className="mc-cc-head">
              <span className="mc-cc-icon">
                <CookieGlyph />
              </span>
              <h2 id="mc-cc-title">{t(centre.title)}</h2>
              <button type="button" className="mc-cc-close" aria-label={t(centre.close)} onClick={() => setOpen(false)} data-autofocus>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>

            <div className="mc-cc-body">
              <p className="mc-cc-intro">{t(centre.intro)}</p>
              <ul className="mc-cc-cats">
                {categories.map((c) => (
                  <li key={c.id}>
                    <div className="mc-cc-cat-top">
                      <strong>{t(c.name)}</strong>
                      {c.id === "necessary" ? (
                        <span className="mc-cc-pill">{t(centre.alwaysOn)}</span>
                      ) : (
                        <Switch
                          on={draft[c.id]}
                          label={t(c.name)}
                          onChange={(v) => setDraft((d) => ({ ...d, [c.id]: v }))}
                        />
                      )}
                    </div>
                    <p>{t(c.body)}</p>
                    <small>{t(c.tools)}</small>
                  </li>
                ))}
              </ul>
              <Link href={POLICY_HREF} className="mc-cc-link" onClick={() => setOpen(false)}>
                {t(centre.policyLink)}
              </Link>
            </div>

            <footer className="mc-cc-foot">
              <button type="button" className="mc-cc-btn is-outline" onClick={() => decide(NONE)}>
                {t(centre.rejectAll)}
              </button>
              <button type="button" className="mc-cc-btn is-outline" onClick={() => decide(draft)}>
                {t(centre.save)}
              </button>
              <button type="button" className="mc-cc-btn is-solid" onClick={() => decide(ALL)}>
                {t(centre.acceptAll)}
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
