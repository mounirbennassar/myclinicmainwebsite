/*
 * Cookie consent: one record in this visitor's browser.
 *
 * Nothing but strictly necessary storage runs until the visitor chooses.
 * Analytics and marketing tags are injected by <Trackers /> only for the
 * categories granted here. A choice lasts CONSENT_DAYS, and bumping
 * CONSENT_VERSION (when the Cookie Policy changes materially) asks everyone
 * again. Rejecting is remembered exactly like accepting, so the banner never
 * nags a visitor who said no.
 */

export type Category = "analytics" | "marketing";
export type Choice = Record<Category, boolean>;
type Stored = Choice & { v: number; at: string };

const KEY = "mc_consent";
export const CONSENT_VERSION = 1;
const CONSENT_DAYS = 365;
const CHANGE = "mc:consent";
const OPEN = "mc:cookie-settings";

let cached: { raw: string | null; value: Choice | null } | null = null;
/** Used only when the browser blocks storage, so the choice still holds for this page view. */
let memory: Choice | null = null;

function parse(raw: string | null): Choice | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<Stored>;
    if (s.v !== CONSENT_VERSION || !s.at) return null;
    if (Date.now() - Date.parse(s.at) > CONSENT_DAYS * 86400000) return null;
    return { analytics: s.analytics === true, marketing: s.marketing === true };
  } catch {
    return null;
  }
}

/** The visitor's current choice, or null when they have not chosen (or it expired). */
export function readConsent(): Choice | null {
  if (memory) return memory;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* storage blocked: treat as "not chosen" */
  }
  // useSyncExternalStore needs a stable object while nothing changed.
  if (cached && cached.raw === raw) return cached.value;
  cached = { raw, value: parse(raw) };
  return cached.value;
}

export function granted(c: Category): boolean {
  return typeof window !== "undefined" && readConsent()?.[c] === true;
}

/* First-party cookies the tags leave on .myclinic.com.sa, by category. Third-party
   cookies (facebook.com, doubleclick.net, …) can only be removed by the visitor. */
const OWN_COOKIES: Record<Category, RegExp> = {
  analytics: /^(_ga|_ga_.*|_gid)$/,
  marketing: /^(_gcl_.*|_fbp|_fbc|_ttp|ttcsid.*|_tt_enable_cookie|_scid.*|_sctr|_twpid|_twsid|li_.*|_uetsid|_uetvid)$/,
};
const OWN_STORAGE: Record<Category, RegExp> = {
  analytics: /^$/,
  marketing: /^(_gcl_ls|u_sclid.*|u_scsid.*|tt_.*|lastExternalReferrer.*|li_.*)$/,
};

function forget(c: Category) {
  const host = location.hostname;
  const domains = ["", host, "." + host, "." + host.split(".").slice(-3).join("."), "." + host.split(".").slice(-2).join(".")];
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0].trim();
    if (!OWN_COOKIES[c].test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ""}`;
    }
  }
  for (const store of [localStorage, sessionStorage]) {
    for (const k of Object.keys(store)) if (OWN_STORAGE[c].test(k)) store.removeItem(k);
  }
}

export function saveConsent(next: Choice) {
  const before = readConsent();
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: CONSENT_VERSION, at: new Date().toISOString(), ...next }));
  } catch {
    memory = next;
  }
  const all: Category[] = ["analytics", "marketing"];
  // Clear every category that is not allowed, including cookies left by visits
  // from before the banner existed (those visitors have no record to compare).
  all.filter((c) => !next[c]).forEach(forget);
  const revoked = all.filter((c) => before?.[c] && !next[c]);
  window.dispatchEvent(new Event(CHANGE));
  // A tag that already ran cannot be unloaded from the page: reload so the
  // withdrawal takes effect at once instead of on the next visit.
  if (revoked.length) location.reload();
}

/**
 * Clears the declined categories again on every page load. Some tags (TikTok,
 * X) rewrite their cookies while the old page unloads, which is just after a
 * withdrawal deleted them, so one clean-up at save time is not enough.
 */
export function sweepDeclined() {
  const c = readConsent();
  if (!c) return;
  (["analytics", "marketing"] as Category[]).filter((k) => !c[k]).forEach(forget);
}

export function subscribeConsent(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(CHANGE, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Opens the preference centre from anywhere (footer links, the Cookie Policy page). */
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN));
}

export function onOpenCookieSettings(cb: () => void) {
  window.addEventListener(OPEN, cb);
  return () => window.removeEventListener(OPEN, cb);
}
