"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useLang } from "@/app/i18n/context";
import { openCookieSettings, readConsent, subscribeConsent } from "@/app/lib/consent";
import { INVENTORY, LAST_REVIEWED, type Entry } from "./inventory";

type T = { en: string; ar: string };

/*
 * INTERIM WORDING around the inventory: the vendor's Cookie Policy (PDPL pack,
 * Nov 2026) replaces the prose in `copy`. The inventory tables come from the
 * live-site cookie review in ./inventory.ts.
 */
const copy = {
  eyebrow: { en: "My Clinic", ar: "عيادتي" },
  title: { en: "Cookie Policy", ar: "سياسة ملفات تعريف الارتباط" },
  updated: { en: "Last reviewed", ar: "آخر مراجعة" },
  intro: {
    en: "Cookies are small files a website saves in your browser. Similar technologies, such as local storage, work the same way. This page lists every cookie and similar technology the My Clinic website uses, what each one is for and how long it is kept, and how you can control them.",
    ar: "ملفات تعريف الارتباط ملفات صغيرة يحفظها الموقع في متصفحك، وتعمل التقنيات المشابهة مثل التخزين المحلي بالطريقة نفسها. توضح هذه الصفحة كل ملف وتقنية مشابهة يستخدمها موقع عيادتي، والغرض منها، ومدة الاحتفاظ بها، وكيف تتحكم بها.",
  },
  choiceTitle: { en: "Your choice on this device", ar: "اختيارك على هذا الجهاز" },
  notChosen: { en: "Not chosen yet", ar: "لم تختر بعد" },
  allowed: { en: "Allowed", ar: "مسموح" },
  blocked: { en: "Not allowed", ar: "غير مسموح" },
  alwaysOn: { en: "Always on", ar: "مفعلة دائما" },
  change: { en: "Change cookie settings", ar: "تغيير إعدادات ملفات تعريف الارتباط" },
  cols: {
    name: { en: "Name", ar: "الاسم" },
    provider: { en: "Provider", ar: "الجهة" },
    purpose: { en: "Purpose", ar: "الغرض" },
    kept: { en: "Kept for", ar: "مدة الاحتفاظ" },
  },
  browserTitle: { en: "Controlling cookies in your browser", ar: "التحكم بملفات تعريف الارتباط من المتصفح" },
  browserBody: {
    en: "You can also block or delete cookies in your browser settings. Blocking strictly necessary cookies may stop parts of the site from working. Cookies set by other companies (for example on facebook.com or doubleclick.net) can only be deleted from your browser.",
    ar: "يمكنك أيضا حظر ملفات تعريف الارتباط أو حذفها من إعدادات متصفحك. وقد يؤدي حظر الملفات الضرورية إلى توقف أجزاء من الموقع عن العمل. أما الملفات التي تضعها جهات أخرى (مثل facebook.com أو doubleclick.net) فلا يمكن حذفها إلا من متصفحك.",
  },
  moreTitle: { en: "Your personal data", ar: "بياناتك الشخصية" },
  moreBody: {
    en: "How we handle personal data, and how to contact us about it, is explained in our Privacy Policy.",
    ar: "نوضح في سياسة الخصوصية كيف نتعامل مع بياناتك الشخصية وكيف تتواصل معنا بشأنها.",
  },
  privacy: { en: "Privacy Policy", ar: "سياسة الخصوصية" },
  home: { en: "Back to Home", ar: "العودة للرئيسية" },
  rights: { en: "All rights reserved.", ar: "جميع الحقوق محفوظة." },
} satisfies Record<string, T | Record<string, T>>;

const BROWSERS = [
  { name: "Chrome", href: "https://support.google.com/chrome/answer/95647" },
  { name: "Safari", href: "https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" },
  { name: "Safari iPhone", href: "https://support.apple.com/en-us/105082" },
  { name: "Firefox", href: "https://support.mozilla.org/kb/clear-cookies-and-site-data-firefox" },
  { name: "Edge", href: "https://support.microsoft.com/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" },
];

/** Several cookies that share one row are listed one per line, never broken mid-name. */
function Names({ name, className }: { name: string; className: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      {name.split(", ").map((n) => (
        <code key={n} dir="ltr" className={`font-mono font-semibold text-on-surface break-words ${className}`}>
          {n}
        </code>
      ))}
    </span>
  );
}

function Rows({ items, t }: { items: Entry[]; t: (s: T) => string }) {
  return (
    <>
      {/* Wide screens: a table. */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-outline-variant/50 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-surface-container-low text-on-surface-variant">
            <tr>
              <th className="text-start font-bold px-4 py-3 w-[22%]">{t(copy.cols.name)}</th>
              <th className="text-start font-bold px-4 py-3 w-[18%]">{t(copy.cols.provider)}</th>
              <th className="text-start font-bold px-4 py-3">{t(copy.cols.purpose)}</th>
              <th className="text-start font-bold px-4 py-3 w-[16%]">{t(copy.cols.kept)}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.name + e.domain} className="border-t border-outline-variant/40 align-top">
                <td className="px-4 py-3">
                  <Names name={e.name} className="text-[12.5px]" />
                  <span dir="ltr" className="block text-[11.5px] text-on-surface-variant/80 mt-1 break-all">{e.domain}</span>
                  <span className="block text-[11px] text-on-surface-variant/70">{t(e.kind)}</span>
                </td>
                <td className="px-4 py-3 text-on-surface">{t(e.provider)}</td>
                <td className="px-4 py-3 text-on-surface-variant leading-relaxed">{t(e.purpose)}</td>
                <td className="px-4 py-3 text-on-surface whitespace-nowrap">{t(e.kept)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phones: one card per entry. */}
      <ul className="md:hidden grid gap-3">
        {items.map((e) => (
          <li key={e.name + e.domain} className="rounded-2xl border border-outline-variant/50 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <Names name={e.name} className="text-[13px]" />
              <span className="text-[12px] font-bold text-primary whitespace-nowrap">{t(e.kept)}</span>
            </div>
            <p className="text-[12px] text-on-surface-variant/80 mt-1">
              {t(e.provider)} · <span dir="ltr">{e.domain}</span> · {t(e.kind)}
            </p>
            <p className="text-[13.5px] text-on-surface-variant leading-relaxed mt-2">{t(e.purpose)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function CookiePolicy() {
  const { lang, setLang } = useLang();
  const ar = lang === "ar";
  const t = (s: T) => (ar ? s.ar : s.en);
  const choice = useSyncExternalStore(subscribeConsent, readConsent, () => null);
  const status = (id: string) =>
    id === "necessary" ? t(copy.alwaysOn) : !choice ? t(copy.notChosen) : choice[id as "analytics" | "marketing"] ? t(copy.allowed) : t(copy.blocked);
  const tone = (id: string) =>
    id === "necessary" || (choice && choice[id as "analytics" | "marketing"])
      ? "bg-[#e3f6ee] text-[#00603f]"
      : choice
        ? "bg-surface-container text-on-surface-variant"
        : "bg-[#fff4dc] text-[#8a5a00]";

  return (
    <div dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-surface">
      <header className="sticky top-0 w-full z-50 glass-effect shadow-clinical">
        <div className="flex justify-between items-center max-w-7xl mx-auto px-4 md:px-8 py-4">
          <Link href="/">
            <img src="/myclinic-frame-logo.webp" alt="My Clinic" className="h-12 w-auto" />
          </Link>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="flex items-center bg-surface-container rounded-full overflow-hidden text-[11px] font-bold border border-outline-variant/50">
              <button onClick={() => setLang("en")} className={`px-2.5 py-1.5 transition-all ${lang === "en" ? "bg-primary text-white" : "text-on-surface-variant"}`}>EN</button>
              <button onClick={() => setLang("ar")} className={`px-2.5 py-1.5 transition-all ${lang === "ar" ? "bg-primary text-white" : "text-on-surface-variant"}`}>AR</button>
            </div>
            <Link href="/" className="flex items-center gap-2 text-primary font-bold text-sm hover:underline">
              <span className={`material-symbols-outlined text-base ${ar ? "rotate-180" : ""}`}>arrow_back</span>
              <span className="hidden sm:inline">{t(copy.home)}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-8 py-14 md:py-20">
        <div className="mb-10 max-w-3xl">
          <span className="text-secondary font-extrabold text-xs uppercase tracking-[0.2em] block mb-4">{t(copy.eyebrow)}</span>
          <h1 className="text-3xl md:text-4xl font-headline font-extrabold text-primary tracking-tight mb-3">{t(copy.title)}</h1>
          <p className="text-on-surface-variant font-medium text-sm mb-6">
            {t(copy.updated)}: {t(LAST_REVIEWED)}
          </p>
          <p className="text-on-surface-variant font-medium leading-relaxed">{t(copy.intro)}</p>
        </div>

        {/* Current choice + a way to change it. */}
        <div className="mb-14 rounded-3xl border border-primary/15 bg-white p-5 md:p-6 shadow-[0_18px_40px_-28px_rgba(0,40,90,0.45)]">
          <div className="flex flex-col md:flex-row md:items-center gap-5 md:gap-8">
            <div className="flex-1">
              <h2 className="text-base font-extrabold text-primary mb-3">{t(copy.choiceTitle)}</h2>
              <div className="flex flex-wrap gap-2">
                {INVENTORY.map((g) => (
                  <span key={g.id} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-bold ${tone(g.id)}`}>
                    {t(g.name)}
                    <span className="opacity-60">·</span>
                    {status(g.id)}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={openCookieSettings}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-white font-bold text-sm px-6 py-3 hover:bg-[#003b77] transition-colors"
            >
              {t(copy.change)}
            </button>
          </div>
        </div>

        <div className="space-y-14">
          {INVENTORY.map((g) => (
            <section key={g.id} id={g.id} className="scroll-mt-28">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-xl md:text-2xl font-extrabold text-primary">{t(g.name)}</h2>
                <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${tone(g.id)}`}>{status(g.id)}</span>
              </div>
              <p className="text-on-surface-variant font-medium leading-relaxed mb-5 max-w-3xl">{t(g.body)}</p>
              <Rows items={g.items} t={t} />
            </section>
          ))}

          <section className="border-t border-outline-variant/40 pt-12 grid md:grid-cols-2 gap-10">
            <div>
              <h2 className="text-xl font-extrabold text-primary mb-3">{t(copy.browserTitle)}</h2>
              <p className="text-on-surface-variant font-medium leading-relaxed mb-4">{t(copy.browserBody)}</p>
              <div className="flex flex-wrap gap-2">
                {BROWSERS.map((b) => (
                  <a
                    key={b.name}
                    href={b.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="rounded-full border border-outline-variant/60 bg-white px-3.5 py-1.5 text-[13px] font-bold text-primary hover:border-primary transition-colors"
                  >
                    {b.name}
                  </a>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-primary mb-3">{t(copy.moreTitle)}</h2>
              <p className="text-on-surface-variant font-medium leading-relaxed mb-4">{t(copy.moreBody)}</p>
              <Link href="/privacy-policy" className="font-bold text-primary underline underline-offset-4">
                {t(copy.privacy)}
              </Link>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200/50 bg-slate-50 py-8 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
          <span>© {new Date().getFullYear()} My Clinic. {t(copy.rights)}</span>
          <span className="flex gap-5">
            <Link href="/privacy-policy" className="hover:text-primary">{t(copy.privacy)}</Link>
            <button type="button" onClick={openCookieSettings} className="hover:text-primary">{t(copy.change)}</button>
          </span>
        </div>
      </footer>
    </div>
  );
}
