/*
 * Every word of the cookie banner and preference centre, in both languages.
 *
 * INTERIM WORDING: the vendor's "Cookie Consent Banner & Preference Centre"
 * document (PDPL pack, Nov 2026) replaces this text. Swap the strings here;
 * the components read nothing else. No Arabic diacritics (site rule).
 */

type T = { en: string; ar: string };

export const POLICY_HREF = "/cookie-policy";

export const banner = {
  label: { en: "Cookie notice", ar: "إشعار ملفات تعريف الارتباط" } as T,
  body: {
    en: "We use essential cookies to run this site. With your permission we also use analytics and advertising cookies to improve it and measure our ads.",
    ar: "نستخدم ملفات تعريف الارتباط الضرورية لتشغيل الموقع، وبموافقتك نستخدم ملفات التحليلات والإعلانات لتحسينه وقياس إعلاناتنا.",
  } as T,
  policy: { en: "Cookie Policy", ar: "سياسة ملفات تعريف الارتباط" } as T,
  accept: { en: "Accept all", ar: "قبول الكل" } as T,
  reject: { en: "Reject", ar: "رفض" } as T,
  settings: { en: "Settings", ar: "الإعدادات" } as T,
};

export const centre = {
  title: { en: "Cookie settings", ar: "إعدادات ملفات تعريف الارتباط" } as T,
  intro: {
    en: "Choose which cookies we may use. Strictly necessary cookies are always on because the site cannot work without them. You can change your choice at any time from “Cookie settings” at the bottom of every page.",
    ar: "اختر ملفات تعريف الارتباط التي تسمح لنا باستخدامها. الملفات الضرورية تعمل دائما لأن الموقع لا يعمل بدونها. ويمكنك تغيير اختيارك في أي وقت من رابط «إعدادات ملفات تعريف الارتباط» أسفل كل صفحة.",
  } as T,
  alwaysOn: { en: "Always on", ar: "مفعلة دائما" } as T,
  save: { en: "Save my choices", ar: "حفظ اختياراتي" } as T,
  acceptAll: { en: "Accept all", ar: "قبول الكل" } as T,
  rejectAll: { en: "Reject all", ar: "رفض الكل" } as T,
  close: { en: "Close", ar: "إغلاق" } as T,
  policyLink: { en: "Read the Cookie Policy", ar: "اقرأ سياسة ملفات تعريف الارتباط" } as T,
};

export const categories: { id: "necessary" | "analytics" | "marketing"; name: T; body: T; tools: T }[] = [
  {
    id: "necessary",
    name: { en: "Strictly necessary", ar: "ضرورية" },
    body: {
      en: "Keep the site secure and working, and remember your language and your cookie choice.",
      ar: "تحافظ على أمان الموقع وعمله، وتتذكر لغتك واختيارك لملفات تعريف الارتباط.",
    },
    tools: { en: "My Clinic", ar: "عيادتي" },
  },
  {
    id: "analytics",
    name: { en: "Analytics", ar: "التحليلات" },
    body: {
      en: "Count visits and show us how pages are used, so we can improve them.",
      ar: "تحسب الزيارات وتوضح لنا كيف تستخدم الصفحات حتى نحسنها.",
    },
    tools: { en: "Google Analytics", ar: "Google Analytics" },
  },
  {
    id: "marketing",
    name: { en: "Advertising", ar: "الإعلانات" },
    body: {
      en: "Measure how our ads perform and show you relevant My Clinic ads on other sites and apps.",
      ar: "تقيس أداء إعلاناتنا وتعرض لك إعلانات عيادتي المناسبة على المواقع والتطبيقات الأخرى.",
    },
    tools: { en: "Google Ads, Meta, TikTok, Snapchat, X, LinkedIn", ar: "Google Ads، Meta، TikTok، Snapchat، X، LinkedIn" },
  },
];
