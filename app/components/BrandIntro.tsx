"use client";

import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BRAND_MESSAGE, BRAND_PILLARS, BRAND_STATS } from "@/app/lib/brand-message";

type L = { en: string; ar: string };

/** framer-motion reveal (GSAP ScrollTrigger reveals can stick at opacity 0 on these pages). */
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Wraps each phrase in `marks` with a highlight span, leaving the sentence
 * itself untouched. Solid colour + a highlighter band, never bg-clip-text:
 * Chrome drops Tajawal's hamza and dot marks inside clipped-gradient text.
 */
function highlight(text: string, marks: string[]): ReactNode {
  const re = new RegExp(`(${marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i");
  return text.split(re).map((part, i) =>
    marks.some((m) => m.toLowerCase() === part.toLowerCase()) ? (
      <span key={i} className="text-primary [box-decoration-break:clone] bg-[linear-gradient(to_top,rgba(92,213,248,0.3)_0.3em,transparent_0.3em)]">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

const INTRO_MARKS = {
  ar: ["أكثر من 300 استشاري وأخصائي", "أكثر من 50 تخصص دقيق"],
  en: ["more than 300 consultants and specialists", "more than 50 subspecialties"],
};

/** "+300" reads naturally in Arabic, "300+" in English. */
export const statValue = (v: string, isRtl: boolean) => (isRtl || !v.startsWith("+") ? v : `${v.slice(1)}+`);

export function BrandEyebrow({ isRtl, label }: { isRtl: boolean; label: L }) {
  return (
    <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/[0.07] text-primary font-extrabold ring-1 ring-primary/10 ${isRtl ? "text-[13px]" : "text-[11px] uppercase tracking-[0.15em]"}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-secondary" aria-hidden />
      {isRtl ? label.ar : label.en}
    </span>
  );
}

/** "عيادتي… صحتك تهمنا." set as a signature line. */
export function BrandTagline({ isRtl, className = "" }: { isRtl: boolean; className?: string }) {
  return (
    <p className={`flex items-center gap-4 ${className}`}>
      <span className="h-px w-10 md:w-14 bg-gradient-to-r from-primary to-secondary shrink-0" aria-hidden />
      <span className={`font-headline font-extrabold text-primary text-xl md:text-2xl ${isRtl ? "" : "tracking-tight"}`}>
        {isRtl ? BRAND_MESSAGE.tagline.ar : BRAND_MESSAGE.tagline.en}
      </span>
    </p>
  );
}

/** The four promises from the message, as icon tiles. `tone` picks light or dark surfaces. */
export function BrandPillars({ isRtl, tone = "light" }: { isRtl: boolean; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <ul className="grid grid-cols-2 gap-3">
      {BRAND_PILLARS.map((p) => (
        <li
          key={p.icon}
          className={`flex flex-col gap-3 rounded-2xl p-4 ${dark ? "bg-white/[0.08] ring-1 ring-white/15" : "bg-white ring-1 ring-outline-variant/30 shadow-clinical"}`}
        >
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${dark ? "bg-white/15 text-secondary-fixed" : "bg-primary/10 text-primary"}`}>
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden>
              {p.icon}
            </span>
          </span>
          <span className={`text-[13px] md:text-sm font-bold leading-snug ${dark ? "text-white" : "text-on-surface"}`}>{isRtl ? p.label.ar : p.label.en}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Home page "About My Clinic" band: the full official message, with the two
 * headline figures and the four promises in a brand panel beside it.
 */
export default function BrandIntro({ isRtl }: { isRtl: boolean }) {
  const pick = (l: L) => (isRtl ? l.ar : l.en);
  return (
    <section className="relative overflow-hidden bg-white py-16 md:py-28" aria-labelledby="brand-intro-title">
      <div
        className="absolute -top-32 -end-32 w-[28rem] h-[28rem] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(92,213,248,0.18) 0%, transparent 70%)" }}
        aria-hidden
      />
      <div className="relative max-w-7xl mx-auto px-4 md:px-8 grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
        <Reveal className="lg:col-span-7">
          <BrandEyebrow isRtl={isRtl} label={{ en: "About My Clinic", ar: "عن عيادتي" }} />
          <h2
            id="brand-intro-title"
            className={`mt-6 font-headline font-extrabold text-on-surface text-[26px] md:text-[38px] ${isRtl ? "leading-[1.6]" : "leading-[1.25] tracking-tight"} [text-wrap:pretty]`}
          >
            {highlight(pick(BRAND_MESSAGE.intro), isRtl ? INTRO_MARKS.ar : INTRO_MARKS.en)}
          </h2>
          <div className="mt-6 space-y-4 text-on-surface-variant text-base md:text-lg leading-[1.9] [text-wrap:pretty] max-w-2xl">
            <p>{pick(BRAND_MESSAGE.approach)}</p>
            <p>{pick(BRAND_MESSAGE.journey)}</p>
          </div>
          <BrandTagline isRtl={isRtl} className="mt-8" />
          <Link
            href="/about-us"
            className="group mt-9 inline-flex items-center gap-2 text-primary font-extrabold hover:gap-3 transition-all"
          >
            {isRtl ? "تعرف على عيادتي" : "Get to know My Clinic"}
            <span className={`material-symbols-outlined text-[20px] ${isRtl ? "rotate-180" : ""}`} aria-hidden>
              arrow_forward
            </span>
          </Link>
        </Reveal>

        <Reveal className="lg:col-span-5" delay={0.12}>
          <div className="relative overflow-hidden rounded-[2rem] bg-primary text-white p-7 md:p-9 shadow-[0_40px_90px_-40px_rgba(0,77,153,0.7)]">
            <div
              className="absolute -top-24 -end-20 w-72 h-72 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(92,213,248,0.35) 0%, transparent 70%)" }}
              aria-hidden
            />
            <div className="relative grid grid-cols-2 gap-4">
              {BRAND_STATS.map((s) => (
                <div key={s.value}>
                  <p className="font-headline text-5xl md:text-6xl font-extrabold tracking-tight" dir="ltr" style={{ textAlign: isRtl ? "right" : "left" }}>
                    {statValue(s.value, isRtl)}
                  </p>
                  <p className="mt-2 text-sm font-bold text-white/80">{pick(s.label)}</p>
                </div>
              ))}
            </div>
            <p className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 ring-1 ring-white/15 px-3.5 py-1.5 text-[13px] font-bold">
              <span className="material-symbols-outlined text-[18px] text-secondary-fixed" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden>
                location_on
              </span>
              {isRtl ? "جدة والرياض" : "Jeddah & Riyadh"}
            </p>
            <div className="relative mt-7 pt-7 border-t border-white/15">
              <BrandPillars isRtl={isRtl} tone="dark" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
