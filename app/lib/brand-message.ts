/**
 * My Clinic's official introduction: the ONE wording for "who we are".
 *
 * The Arabic is the clinic's approved message (2026-12), kept word for word
 * apart from two house rules: no tashkeel, and hamza on أكثر. The English is
 * our translation of it. The About page, the home page intro, the footer and
 * the site's meta descriptions all read from here, so the headline numbers
 * (300+ consultants and specialists, 50+ subspecialties) can't drift apart
 * again. The landing-pages repo (lp) keeps an identical copy: change both.
 */

type L = { en: string; ar: string };

export const BRAND_MESSAGE = {
  /** Paragraph 1, whole. */
  intro: {
    ar: "عيادتي، منظومة رعاية صحية متكاملة تضم أكثر من 300 استشاري وأخصائي في أكثر من 50 تخصص دقيق في جدة والرياض.",
    en: "My Clinic is an integrated healthcare system bringing together more than 300 consultants and specialists across more than 50 subspecialties in Jeddah and Riyadh.",
  },
  /** Paragraph 1 split for a headline + subline (About hero). */
  headline: { ar: "منظومة رعاية صحية متكاملة", en: "An integrated healthcare system" },
  reach: {
    ar: "تضم أكثر من 300 استشاري وأخصائي في أكثر من 50 تخصص دقيق في جدة والرياض.",
    en: "More than 300 consultants and specialists across more than 50 subspecialties in Jeddah and Riyadh.",
  },
  /** Paragraph 2. */
  approach: {
    ar: "نتبنى نهجا استباقيا يتجاوز علاج المرض إلى الحفاظ على الصحة والوقاية وتحسين النتائج الصحية، من خلال خبرات طبية متميزة وتقنيات متقدمة وتجربة رعاية تضع الإنسان أولا.",
    en: "We take a proactive approach that goes beyond treating illness to preserving health, preventing disease and improving health outcomes, through outstanding medical expertise, advanced technology and a care experience that puts people first.",
  },
  /** Paragraph 3. */
  journey: {
    ar: "نرافقك في مختلف مراحل حياتك، من أجل صحة أفضل وجودة حياة أعلى.",
    en: "We are with you through every stage of life, for better health and a higher quality of life.",
  },
  /** Closing line. */
  tagline: { ar: "عيادتي… صحتك تهمنا.", en: "My Clinic… your health matters to us." },
} satisfies Record<string, L>;

/** The headline figures, as the message states them. */
export const BRAND_STATS: { value: string; label: L }[] = [
  { value: "+300", label: { ar: "استشاري وأخصائي", en: "Consultants & specialists" } },
  { value: "+50", label: { ar: "تخصص دقيق", en: "Subspecialties" } },
];

/** The four promises inside paragraph 2, for icon cards. Icons are in layout.tsx's subset. */
export const BRAND_PILLARS: { icon: string; label: L }[] = [
  { icon: "shield_with_heart", label: { ar: "الوقاية والحفاظ على الصحة", en: "Prevention and lasting health" } },
  { icon: "stethoscope", label: { ar: "خبرات طبية متميزة", en: "Outstanding medical expertise" } },
  { icon: "biotech", label: { ar: "تقنيات متقدمة", en: "Advanced technology" } },
  { icon: "volunteer_activism", label: { ar: "تجربة رعاية تضع الإنسان أولا", en: "Care that puts people first" } },
];

/** One-sentence form for meta descriptions and the footer. */
export const BRAND_SHORT: L = {
  ar: "منظومة رعاية صحية متكاملة تضم أكثر من 300 استشاري وأخصائي في أكثر من 50 تخصص دقيق في جدة والرياض.",
  en: "An integrated healthcare system with 300+ consultants and specialists across 50+ subspecialties in Jeddah and Riyadh.",
};
