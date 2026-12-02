import type { Metadata } from "next";
import CookiePolicy from "./CookiePolicy";

export const metadata: Metadata = {
  title: "سياسة ملفات تعريف الارتباط | Cookie Policy — My Clinic | عيادتي",
  description:
    "كيف يستخدم موقع عيادتي ملفات تعريف الارتباط وكيف تتحكم بها. How the My Clinic website uses cookies and how to control them.",
  alternates: { canonical: "/cookie-policy" },
};

export default function Page() {
  return <CookiePolicy />;
}
