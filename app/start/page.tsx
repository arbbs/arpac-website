import type { Metadata } from "next";
import { Shell } from "../components/Shell";
import { OG_BASE } from "../../lib/site";
import { StartForm } from "./StartForm";

// The short page social bios link to (e.g. TikTok: /start?utm_source=tiktok):
// name, email and mobile only. Kept out of search results; /check is the
// full version for people who find the site themselves.
const title = "Get a call back";
const description = "Leave your name, email and mobile and we will call you back. Free, with no obligation.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/start" },
  robots: { index: false, follow: true },
  openGraph: { ...OG_BASE, title, description, url: "/start" },
};

export default function StartPage() {
  return (
    <Shell hideCta>
      <h1>Get a free call back</h1>
      <p className="lead">Leave your details and we will call you within one working day. It is free and there is no obligation.</p>
      <StartForm />
    </Shell>
  );
}
