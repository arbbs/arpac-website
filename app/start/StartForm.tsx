"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "../../lib/site";
import { landingSource } from "../../lib/landing-source";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; text: string };

/** Name, email and mobile, saved as a website enquiry (shows in the app's Enquiries). */
export function StartForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const opened = useRef(0);
  useEffect(() => {
    opened.current = Date.now();
    landingSource(); // fix where the visit came from (e.g. TikTok) on arrival
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    // Bots fill hidden fields and submit instantly; people don't.
    if (f.get("website") || Date.now() - opened.current < 2000) {
      setState({ kind: "done" });
      return;
    }
    setState({ kind: "sending" });
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_website_enquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({
          p_name: f.get("name"),
          p_email: f.get("email"),
          p_phone: f.get("phone"),
          p_business_type: null,
          p_needs: [],
          p_message: "Call back request (quick form)",
          p_consent: f.get("consent") === "yes",
          p_source: landingSource().label,
        }),
      });
      if (res.ok) {
        setState({ kind: "done" });
        return;
      }
      const body = await res.json().catch(() => ({}));
      setState({ kind: "error", text: body?.message || "Something went wrong. Please call us on 020 3743 7144 or email info@ar-bookkeeping.com." });
    } catch {
      setState({ kind: "error", text: "We could not send that. Please check your connection, or call us on 020 3743 7144." });
    }
  }

  if (state.kind === "done") {
    return (
      <div className="formDone" role="status">
        <h2>Thank you</h2>
        <p>We have your details and will call you within one working day. There is no charge for this first conversation.</p>
        <p>
          In the meantime, our <Link href="/guides">guides</Link> explain the main rules in plain English.
        </p>
      </div>
    );
  }

  const sending = state.kind === "sending";
  return (
    <form className="checkForm" onSubmit={submit}>
      <fieldset>
        <label className="field">
          <span>Name</span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" />
        </label>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" inputMode="email" />
        </label>
        <label className="field">
          <span>Mobile number</span>
          <input name="phone" type="tel" required minLength={7} maxLength={25} pattern="[0-9+() \-]{7,25}" autoComplete="tel" inputMode="tel" />
        </label>
        <label className="hp" aria-hidden="true">
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </fieldset>

      <label className="consent">
        <input type="checkbox" name="consent" value="yes" required />
        <span>
          I agree that AR Payroll &amp; Consultancy Ltd can contact me about this enquiry by phone or email. See our{" "}
          <Link href="/privacy-policy">privacy policy</Link>.
        </span>
      </label>

      {state.kind === "error" && (
        <p className="formError" role="alert">
          {state.text}
        </p>
      )}

      <button className="button" type="submit" disabled={sending}>
        {sending ? "Sending…" : "Call me back"}
      </button>
      <p className="hint">General information, not advice. We use your details only to reply to this enquiry.</p>
    </form>
  );
}
