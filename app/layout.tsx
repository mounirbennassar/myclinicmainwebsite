import type { Metadata } from "next";
import { Manrope, Poppins, Tajawal } from "next/font/google";
import "./globals.css";
import { LangProvider } from "./i18n/context";
import CookieConsent from "./components/consent/CookieConsent";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const tajawal = Tajawal({
  variable: "--font-tajawal",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700", "800"],
});

export const metadata: Metadata = {
  // The live apex (NourNet VM). Every relative canonical/OG URL below resolves
  // against this — it must track the domain visitors actually use, and the old
  // myclinicsa.com.sa no longer even resolves.
  metadataBase: new URL("https://myclinic.com.sa"),
  title: "My Clinic | عيادتي — عيادات متخصصة في جدة والرياض",
  description:
    "عيادتي — تجربة رعاية صحية متكاملة وفاخرة. أكثر من 22 تخصصا طبيا و100 طبيب في جدة والرياض. احجز موعدك الآن 920022811. My Clinic — Premium healthcare with 22+ specialties & 100+ doctors across Jeddah & Riyadh. Book now.",
  openGraph: {
    title: "My Clinic | عيادتي — عيادات متخصصة في جدة والرياض",
    description:
      "تجربة صحية متكاملة وفاخرة — أكثر من 22 تخصصا طبيا و100 طبيب في جدة والرياض. احجز موعدك الآن 920022811.",
    siteName: "My Clinic | عيادتي",
    images: [
      {
        url: "/myclinic-frame-logo.webp",
        width: 800,
        height: 400,
        alt: "My Clinic | عيادتي",
      },
    ],
    locale: "ar_SA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "My Clinic | عيادتي — عيادات متخصصة في جدة والرياض",
    description:
      "تجربة صحية متكاملة وفاخرة — أكثر من 22 تخصصا طبيا و100 طبيب في جدة والرياض. احجز موعدك الآن 920022811.",
    images: ["/myclinic-frame-logo.webp"],
  },
};

// Subset of Material Symbols glyphs actually rendered by the site. Keeping the
// list in the CSS URL makes Google Fonts serve a ~50KB font instead of the full
// ~1.1MB icon set.
//
// An icon used in code but absent here does not fall back to a blank or a
// generic glyph — the browser renders the ligature's literal text, so the page
// shows the words "manage_search" where the magnifier should be. That is not
// obvious from reading either file, so `npm run build` now runs
// scripts/check-icon-subset.mjs and fails when the two drift apart. Add the
// name here when you add the icon in code, or the build will tell you.
const MATERIAL_SYMBOLS_ICONS =
  "3d_rotation,accessibility,add,align_horizontal_center,allergy,apartment,arrow_back,arrow_forward,auto_awesome,biotech,bloodtype,bolt,build,cake,calendar_month,call,cardiology,check,check_circle,checklist,chevron_left,chevron_right,child_care,child_friendly,clinical_notes,close,dentistry,dermatology,diagnosis,diamond,diversity_1,diversity_3,ecg_heart,elderly,emergency,endocrinology,ent,event,event_available,family_restroom,favorite,filter_alt_off,gastroenterology,groups,gynecology,health_and_safety,hearing,history,home,home_health,laser_pointer,lightbulb,local_pharmacy,location_on,lock,mail,manage_search,mark_chat_read,medical_services,medication,menu,metabolism,monitor_heart,monitor_weight,nephrology,neurology,payments,person,physical_therapy,pin_drop,precision_manufacturing,pregnant_woman,psychology,public,pulmonology,radiology,receipt_long,restaurant,rheumatology,rocket_launch,sanitizer,schedule,school,science,screw_top,search,search_off,send,sentiment_very_satisfied,shield,shield_with_heart,shower,skeleton,smartphone,spa,sports_soccer,stadia_controller,star,stethoscope,straighten,support_agent,surgical,touch_app,translate,vaccines,verified,verified_user,video_call,videocam,visibility,visibility_off,vital_signs,volunteer_activism,water_drop,work,zoom_in";

const MATERIAL_SYMBOLS_CSS = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=${MATERIAL_SYMBOLS_ICONS}&display=block`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${manrope.variable} ${poppins.variable} ${tajawal.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Apply the saved language before first paint so statically rendered
            pages show correctly-oriented content immediately (no JS wait). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var l=localStorage.getItem("lang");var v=l==="en"?"en":"ar";var d=document.documentElement;d.lang=v;d.dir=v==="ar"?"rtl":"ltr";}catch(e){}',
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" href={MATERIAL_SYMBOLS_CSS} as="style" />
        <link href={MATERIAL_SYMBOLS_CSS} rel="stylesheet" />
      </head>
      {/* Analytics and ad tags (GA4, Google Ads, Meta, TikTok, Snap, X, LinkedIn) are
          not loaded here: <CookieConsent /> injects them only after the visitor
          allows that category. See app/lib/consent.ts. */}
      <body className="min-h-full flex flex-col font-body bg-surface text-on-surface">
        <LangProvider>
          {children}
          <CookieConsent />
        </LangProvider>
      </body>
    </html>
  );
}
