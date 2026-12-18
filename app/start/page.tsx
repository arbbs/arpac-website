import type { Metadata } from "next";
import Link from "next/link";
import { StartForm } from "./StartForm";

// The link social bios point to (e.g. TikTok: /start?utm_source=tiktok).
// It opens as one small box: name, email and phone, nothing else on the page.
// Kept out of search results; /check is the full version for search visitors.
const title = "Get a free call back";
const description = "Leave your name, email and phone number and we will call you back. Free, with no obligation.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/start" },
  robots: { index: false, follow: true },
};

export default function StartPage() {
  return (
    <main className="startPage">
      <div className="startBox">
        <div className="startHead">
          <span className="startMark" aria-hidden="true">AR</span>
          <div>
            <p className="startName">AR Payroll &amp; Consultancy</p>
            <h1>Get a free call back</h1>
          </div>
        </div>
        <p className="startLead">Leave your details and we will call you within one working day.</p>
        <StartForm />
        <p className="startFoot">
          <Link href="/">ar-bookkeeping.com</Link> · 020 3743 7144
        </p>
      </div>
    </main>
  );
}
