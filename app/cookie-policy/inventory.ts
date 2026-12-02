/*
 * Cookie inventory for the Cookie Policy page.
 *
 * Source: a review of the live site on 2026-12-01 (headless Chrome, first
 * visit to /, /find-doctor and /dental with every category allowed). Retention
 * is what the browser recorded; Chrome caps any cookie at 400 days, shown as
 * 13 months (Google sets _ga and IDE for 2 years). Purposes follow each
 * provider's own documentation. Not documented by their owner, so described
 * from the tag's own script: Meta's lastExternalReferrer*, TikTok's
 * _tt_enable_cookie and tt_* storage, Snap's *_r replicas and u_sc* storage,
 * X's _twsid, LinkedIn's li_adsId, and the individual Tapad cookies.
 *
 * Re-run the review whenever a tag is added or removed (Trackers.tsx), and keep
 * this list, the consent categories in app/lib/consent.ts and the vendor's
 * Cookie Policy text in step.
 */

type T = { en: string; ar: string };

export type Entry = { name: string; domain: string; kind: T; provider: T; purpose: T; kept: T };
export type Group = { id: "necessary" | "analytics" | "marketing"; name: T; body: T; items: Entry[] };

export const LAST_REVIEWED: T = { en: "1 December 2026", ar: "1 ديسمبر 2026" };

const COOKIE: T = { en: "Cookie", ar: "ملف تعريف ارتباط" };
const LOCAL: T = { en: "Local storage", ar: "تخزين محلي" };
const SESSION: T = { en: "Session storage", ar: "تخزين الجلسة" };

const MC: T = { en: "My Clinic", ar: "عيادتي" };
const GOOGLE: T = { en: "Google", ar: "Google" };
const META: T = { en: "Meta", ar: "Meta" };
const TIKTOK: T = { en: "TikTok", ar: "TikTok" };
const SNAP: T = { en: "Snap", ar: "Snap" };
const X: T = { en: "X (Twitter)", ar: "X (تويتر)" };
const LINKEDIN: T = { en: "LinkedIn", ar: "LinkedIn" };

const M13: T = { en: "13 months", ar: "13 شهرا" };
const M12: T = { en: "12 months", ar: "12 شهرا" };
const D90: T = { en: "90 days", ar: "90 يوما" };
const TAB: T = { en: "Until you close the tab", ar: "حتى إغلاق علامة التبويب" };
const CLEAR: T = { en: "Until you clear it", ar: "حتى تحذفه" };

const OWN = "myclinic.com.sa";

export const INVENTORY: Group[] = [
  {
    id: "necessary",
    name: { en: "Strictly necessary", ar: "ضرورية" },
    body: {
      en: "These keep the site secure and working and remember choices you make. They do not track you and cannot be switched off.",
      ar: "تحافظ هذه الملفات على أمان الموقع وعمله وتتذكر اختياراتك. لا تتتبعك ولا يمكن إيقافها.",
    },
    items: [
      {
        name: "mc_consent",
        domain: OWN,
        kind: LOCAL,
        provider: MC,
        purpose: { en: "Remembers your cookie choice, so we do not ask again.", ar: "يتذكر اختيارك لملفات تعريف الارتباط حتى لا نسألك مرة أخرى." },
        kept: M12,
      },
      {
        name: "lang",
        domain: OWN,
        kind: LOCAL,
        provider: MC,
        purpose: { en: "Remembers the language you chose (Arabic or English).", ar: "يتذكر اللغة التي اخترتها (العربية أو الإنجليزية)." },
        kept: CLEAR,
      },
      {
        name: "cookiesession1",
        domain: OWN,
        kind: COOKIE,
        provider: { en: "My Clinic (web firewall)", ar: "عيادتي (جدار حماية الموقع)" },
        purpose: {
          en: "Set by the web application firewall in front of our servers (Fortinet FortiWeb) to recognise returning connections and protect the site from attacks.",
          ar: "يضعه جدار حماية تطبيقات الويب أمام خوادمنا (Fortinet FortiWeb) للتعرف على الاتصالات المتكررة وحماية الموقع من الهجمات.",
        },
        kept: M12,
      },
      {
        name: "mc_utm, mc_referrer, mc_utm_tracked",
        domain: OWN,
        kind: SESSION,
        provider: MC,
        purpose: {
          en: "Remembers which link or advert brought you to the site during this visit, so a booking request you send is credited to it. Not shared with other companies.",
          ar: "يتذكر الرابط أو الإعلان الذي أوصلك إلى الموقع خلال هذه الزيارة، حتى ينسب إليه طلب الحجز الذي ترسله. لا يشارك مع أي جهة أخرى.",
        },
        kept: TAB,
      },
      {
        name: "session",
        domain: OWN,
        kind: COOKIE,
        provider: MC,
        purpose: {
          en: "Keeps My Clinic staff signed in to the internal portal. Never set for website visitors.",
          ar: "يبقي موظفي عيادتي مسجلين في البوابة الداخلية. لا يوضع لزوار الموقع.",
        },
        kept: { en: "7 days", ar: "7 أيام" },
      },
    ],
  },
  {
    id: "analytics",
    name: { en: "Analytics", ar: "التحليلات" },
    body: {
      en: "With your permission, Google Analytics counts visits and shows us how pages are used, so we can improve the site.",
      ar: "بموافقتك، يحسب Google Analytics الزيارات ويوضح لنا كيف تستخدم الصفحات حتى نحسن الموقع.",
    },
    items: [
      {
        name: "_ga",
        domain: "." + OWN,
        kind: COOKIE,
        provider: GOOGLE,
        purpose: { en: "Tells visitors apart so visits can be counted.", ar: "يميز بين الزوار حتى يمكن حساب الزيارات." },
        kept: M13,
      },
      {
        name: "_ga_G0PQZ40KCR",
        domain: "." + OWN,
        kind: COOKIE,
        provider: GOOGLE,
        purpose: { en: "Keeps the state of your current visit for Google Analytics.", ar: "يحفظ حالة زيارتك الحالية لـ Google Analytics." },
        kept: M13,
      },
    ],
  },
  {
    id: "marketing",
    name: { en: "Advertising", ar: "الإعلانات" },
    body: {
      en: "With your permission, these let advertising platforms measure how our ads perform and show you relevant My Clinic ads on other sites and apps. Some are set on the platform's own domain.",
      ar: "بموافقتك، تتيح هذه الملفات لمنصات الإعلان قياس أداء إعلاناتنا وعرض إعلانات عيادتي المناسبة لك على المواقع والتطبيقات الأخرى. ويوضع بعضها على نطاق المنصة نفسها.",
    },
    items: [
      {
        name: "_gcl_au",
        domain: "." + OWN,
        kind: COOKIE,
        provider: GOOGLE,
        purpose: { en: "Links a click on our Google ad to a booking request, to measure the ad.", ar: "يربط النقر على إعلاننا في Google بطلب الحجز لقياس أداء الإعلان." },
        kept: D90,
      },
      {
        name: "_gcl_ls",
        domain: OWN,
        kind: LOCAL,
        provider: GOOGLE,
        purpose: { en: "Keeps a copy of the Google ad-click details used to measure the ad.", ar: "يحفظ نسخة من بيانات النقر على إعلان Google لقياس أدائه." },
        kept: CLEAR,
      },
      {
        name: "IDE",
        domain: ".doubleclick.net",
        kind: COOKIE,
        provider: GOOGLE,
        purpose: { en: "Used by Google to show, limit and measure ads across sites.", ar: "تستخدمه Google لعرض الإعلانات وضبط تكرارها وقياسها عبر المواقع." },
        kept: M13,
      },
      {
        name: "_fbp",
        domain: "." + OWN,
        kind: COOKIE,
        provider: META,
        purpose: { en: "Identifies your browser so Meta can deliver and measure our ads.", ar: "يميز متصفحك حتى تتمكن Meta من عرض إعلاناتنا وقياسها." },
        kept: D90,
      },
      {
        name: "fr",
        domain: ".facebook.com",
        kind: COOKIE,
        provider: META,
        purpose: { en: "Used by Meta to deliver ads, measure them and make them more relevant.", ar: "تستخدمه Meta لعرض الإعلانات وقياسها وجعلها أكثر ملاءمة." },
        kept: D90,
      },
      {
        name: "lastExternalReferrer, lastExternalReferrerTime",
        domain: OWN,
        kind: LOCAL,
        provider: META,
        purpose: { en: "Used by the Meta pixel to record the last outside site that sent you here, for measuring our ads.", ar: "يستخدمه بكسل Meta لتسجيل آخر موقع خارجي أوصلك إلينا لقياس أداء إعلاناتنا." },
        kept: CLEAR,
      },
      {
        name: "_ttp, ttcsid, ttcsid_*, _tt_enable_cookie",
        domain: "." + OWN,
        kind: COOKIE,
        provider: TIKTOK,
        purpose: { en: "Lets TikTok measure our ads and recognise visits from the same browser.", ar: "تتيح لـ TikTok قياس إعلاناتنا والتعرف على الزيارات من المتصفح نفسه." },
        kept: M13,
      },
      {
        name: "_ttp",
        domain: ".tiktok.com",
        kind: COOKIE,
        provider: TIKTOK,
        purpose: { en: "Used by TikTok to measure and improve ads.", ar: "تستخدمه TikTok لقياس الإعلانات وتحسينها." },
        kept: M13,
      },
      {
        name: "tt_sessionId, tt_pixel_session_index, tt_appInfo",
        domain: OWN,
        kind: SESSION,
        provider: TIKTOK,
        purpose: { en: "Keeps the TikTok pixel's record of the current visit.", ar: "يحفظ سجل بكسل TikTok للزيارة الحالية." },
        kept: TAB,
      },
      {
        name: "_scid, _scid_r",
        domain: "." + OWN,
        kind: COOKIE,
        provider: SNAP,
        purpose: { en: "Lets Snapchat measure our ads and recognise visits from the same browser.", ar: "تتيح لـ Snapchat قياس إعلاناتنا والتعرف على الزيارات من المتصفح نفسه." },
        kept: M13,
      },
      {
        name: "_sctr",
        domain: "." + OWN,
        kind: COOKIE,
        provider: SNAP,
        purpose: { en: "Records when the Snap pixel last synced with its advertising partners.", ar: "يسجل آخر مرة تزامن فيها بكسل Snap مع شركائه الإعلانيين." },
        kept: M13,
      },
      {
        name: "TapAd_3WAY_SYNCS, TapAd_DID, TapAd_TS",
        domain: ".tapad.com",
        kind: COOKIE,
        provider: { en: "Tapad (Snap's ad partner)", ar: "Tapad (شريك Snap الإعلاني)" },
        purpose: {
          en: "Set when the Snap pixel syncs with Tapad, an Experian company that links browsers and devices belonging to the same person or household for advertising.",
          ar: "توضع عند تزامن بكسل Snap مع Tapad، وهي شركة تابعة لـ Experian تربط المتصفحات والأجهزة العائدة للشخص أو المنزل نفسه لأغراض إعلانية.",
        },
        kept: { en: "60 days", ar: "60 يوما" },
      },
      {
        name: "sc_at",
        domain: ".snapchat.com",
        kind: COOKIE,
        provider: SNAP,
        purpose: { en: "Used by Snap to recognise the browser across websites.", ar: "تستخدمه Snap للتعرف على المتصفح عبر المواقع." },
        kept: M13,
      },
      {
        name: "X-AB",
        domain: "sc-static.net",
        kind: COOKIE,
        provider: SNAP,
        purpose: { en: "Used by Snap for A/B testing.", ar: "تستخدمه Snap لاختبارات المقارنة بين الإصدارات." },
        kept: { en: "1 day", ar: "يوم واحد" },
      },
      {
        name: "u_sclid, u_sclid_r, u_scsid, u_scsid_r",
        domain: OWN,
        kind: { en: "Local / session storage", ar: "تخزين محلي / تخزين الجلسة" },
        provider: SNAP,
        purpose: { en: "Keeps the Snap pixel's visitor and visit identifiers.", ar: "يحفظ معرفات الزائر والزيارة الخاصة ببكسل Snap." },
        kept: CLEAR,
      },
      {
        name: "_twpid, _twsid",
        domain: "." + OWN,
        kind: COOKIE,
        provider: X,
        purpose: { en: "Lets X measure our ads and recognise visits from the same browser.", ar: "تتيح لـ X قياس إعلاناتنا والتعرف على الزيارات من المتصفح نفسه." },
        kept: M13,
      },
      {
        name: "guest_id, guest_id_ads, guest_id_marketing, personalization_id",
        domain: ".twitter.com",
        kind: COOKIE,
        provider: X,
        purpose: { en: "Used by X to identify the browser and personalise and measure ads.", ar: "تستخدمها X للتعرف على المتصفح وتخصيص الإعلانات وقياسها." },
        kept: M13,
      },
      {
        name: "muc_ads",
        domain: ".t.co",
        kind: COOKIE,
        provider: X,
        purpose: { en: "Used by X for ad measurement.", ar: "تستخدمه X لقياس الإعلانات." },
        kept: M13,
      },
      {
        name: "__cf_bm",
        domain: ".t.co, .twitter.com, .linkedin.com",
        kind: COOKIE,
        provider: { en: "X and LinkedIn (Cloudflare)", ar: "X وLinkedIn (Cloudflare)" },
        purpose: { en: "Cloudflare bot protection on X's and LinkedIn's servers.", ar: "حماية Cloudflare لخوادم X وLinkedIn من البرامج الآلية." },
        kept: { en: "30 minutes", ar: "30 دقيقة" },
      },
      {
        name: "li_fat_id",
        domain: "." + OWN,
        kind: COOKIE,
        provider: LINKEDIN,
        purpose: { en: "Set only after you click a LinkedIn ad: links the click to a booking request, to measure the ad.", ar: "يوضع فقط بعد النقر على إعلان في LinkedIn لربط النقرة بطلب الحجز وقياس الإعلان." },
        kept: { en: "30 days", ar: "30 يوما" },
      },
      {
        name: "li_adsId",
        domain: OWN,
        kind: LOCAL,
        provider: LINKEDIN,
        purpose: { en: "A random identifier the LinkedIn Insight Tag keeps for measuring our ads.", ar: "معرف عشوائي يحفظه وسم LinkedIn Insight لقياس إعلاناتنا." },
        kept: CLEAR,
      },
      {
        name: "bcookie, bscookie",
        domain: ".linkedin.com",
        kind: COOKIE,
        provider: LINKEDIN,
        purpose: { en: "LinkedIn's browser identifier, used to recognise the device.", ar: "معرف المتصفح لدى LinkedIn للتعرف على الجهاز." },
        kept: M12,
      },
      {
        name: "li_sugr",
        domain: ".linkedin.com",
        kind: COOKIE,
        provider: LINKEDIN,
        purpose: { en: "Used by LinkedIn to match the browser to a likely member, for advertising.", ar: "تستخدمه LinkedIn لمطابقة المتصفح مع عضو محتمل لأغراض إعلانية." },
        kept: D90,
      },
      {
        name: "UserMatchHistory, AnalyticsSyncHistory",
        domain: ".linkedin.com",
        kind: COOKIE,
        provider: LINKEDIN,
        purpose: { en: "Keeps LinkedIn's advertising and analytics identifiers in sync.", ar: "تحافظ على تزامن معرفات LinkedIn الإعلانية والتحليلية." },
        kept: { en: "30 days", ar: "30 يوما" },
      },
      {
        name: "lidc",
        domain: ".linkedin.com",
        kind: COOKIE,
        provider: LINKEDIN,
        purpose: { en: "Routes requests to the right LinkedIn data centre.", ar: "يوجه الطلبات إلى مركز بيانات LinkedIn المناسب." },
        kept: { en: "1 day", ar: "يوم واحد" },
      },
    ],
  },
];
