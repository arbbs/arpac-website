"use client";

// Lets the practice know someone is on the site (which page, no cookies) and
// offers a live chat. Messages go to the AR practice app, where the team
// replies; replies appear here while the chat box is open.

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BUSINESS } from "../../lib/site";
import { landingSource } from "../../lib/landing-source";

const API = (process.env.NEXT_PUBLIC_PRACTICE_APP_URL || "https://app.ar-bookkeeping.com").replace(/\/+$/, "");
const PROMPT_AFTER_MS = 12000;
const CHAT_KEY = "arChat"; // this tab only, and only once a chat is started

type Message = { id: string; from: "you" | "team" | "bot"; body: string; at: string };
type Thread = {
  ok: boolean;
  token?: string;
  messages?: Message[];
  contact?: { name: string | null; hasEmail: boolean; hasPhone: boolean };
  error?: string;
};

function privacySignal() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === "1";
}

async function call(path: string, init?: RequestInit): Promise<Thread> {
  try {
    const response = await fetch(`${API}${path}`, {
      ...init,
      mode: "cors",
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
    });
    return (await response.json()) as Thread;
  } catch {
    return { ok: false, error: `We couldn't connect. Please call us on ${BUSINESS.telephoneDisplay}.` };
  }
}

export default function VisitorChat() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [token, setToken] = useState<string | null>(() => {
    // A chat already started in this tab carries on across pages.
    if (typeof window === "undefined") return null;
    try {
      return sessionStorage.getItem(CHAT_KEY);
    } catch {
      return null; // storage blocked: the chat still works until the page is closed
    }
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [contact, setContact] = useState<Thread["contact"]>(undefined);
  const [draft, setDraft] = useState("");
  const [details, setDetails] = useState({ name: "", phone: "", email: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [unread, setUnread] = useState(0);
  const firstVisit = useRef(true);
  const listRef = useRef<HTMLDivElement>(null);
  const seen = useRef(0);
  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const openChat = () => {
    setOpen(true);
    setPrompt(false);
    setUnread(0);
  };

  // Tell the practice which page this is (once per page; no cookies or storage).
  useEffect(() => {
    landingSource(); // fix the landing source on the first page (kept in memory only)
    if (!pathname || privacySignal()) return;
    // First page of the visit: where they came from (a TikTok/Facebook link tag counts too).
    const referrer = firstVisit.current ? landingSource().referrer : "";
    firstVisit.current = false;
    fetch(`${API}/api/website/visit`, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: pathname, referrer }),
    }).catch(() => undefined);
  }, [pathname]);

  // "Need any help?" after a few seconds, once per visit to the site.
  useEffect(() => {
    if (open || dismissed || token) return;
    const timer = window.setTimeout(() => setPrompt(true), PROMPT_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [open, dismissed, token]);

  const applyThread = useCallback((thread: Thread) => {
    if (!thread.ok) return;
    if (thread.messages) {
      setMessages(thread.messages);
      const fromTeam = thread.messages.filter((m) => m.from === "team").length;
      if (fromTeam > seen.current && !openRef.current) setUnread((count) => count + (fromTeam - seen.current));
      seen.current = fromTeam;
    }
    if (thread.contact) setContact(thread.contact);
  }, []);

  // Check for replies: often while open, now and then while closed.
  useEffect(() => {
    if (!token) return;
    let stopped = false;
    const load = async () => {
      const thread = await call(`/api/website/chat?token=${encodeURIComponent(token)}`);
      if (stopped) return;
      if (!thread.ok && thread.error?.includes("ended")) {
        setToken(null);
        try {
          sessionStorage.removeItem(CHAT_KEY);
        } catch {
          /* ignore */
        }
        return;
      }
      applyThread(thread);
    };
    load();
    const timer = window.setInterval(load, open ? 4000 : 20000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [token, open, applyThread]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [open, messages]);

  async function send(extra?: { name?: string; phone?: string; email?: string }) {
    const message = extra ? "" : draft.trim();
    if (!extra && !message) return;
    setSending(true);
    setError("");
    const thread = await call("/api/website/chat", {
      method: "POST",
      body: JSON.stringify({ token, message, page: pathname, ...(extra || {}) }),
    });
    setSending(false);
    if (!thread.ok) {
      setError(thread.error || `Sorry, that didn't send. Please call us on ${BUSINESS.telephoneDisplay}.`);
      return;
    }
    if (thread.token && thread.token !== token) {
      setToken(thread.token);
      try {
        sessionStorage.setItem(CHAT_KEY, thread.token);
      } catch {
        /* ignore */
      }
    }
    applyThread(thread);
    if (!extra) setDraft("");
  }

  const needsContact = Boolean(token) && contact && !contact.hasEmail && !contact.hasPhone;

  // The /start call-back box is the whole page on its own: no chat button over it.
  if (pathname?.startsWith("/start")) return null;

  return (
    <div className="visitorChat" aria-live="polite">
      {prompt && !open && !dismissed ? (
        <div className="chatPrompt" role="dialog" aria-label="Chat with AR Bookkeeping">
          <button type="button" className="chatPromptClose" aria-label="Close" onClick={() => { setPrompt(false); setDismissed(true); }}>
            ×
          </button>
          <p>
            <strong>Hi there 👋</strong>
            <br />
            Need any help with bookkeeping, payroll or tax? We&apos;re here to chat.
          </p>
          <button type="button" className="chatPromptGo" onClick={openChat}>
            Chat with us
          </button>
        </div>
      ) : null}

      {open ? (
        <section className="chatPanel" aria-label="Chat with AR Bookkeeping">
          <header className="chatHeader">
            <span>
              <strong>AR Bookkeeping</strong>
              <small>We usually reply in a few minutes</small>
            </span>
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)}>×</button>
          </header>

          <div className="chatMessages" ref={listRef}>
            <p className="chatMsg team">Hi 👋 How can we help today? Ask us anything about bookkeeping, payroll, VAT or tax.</p>
            {messages.map((message) => (
              <p key={message.id} className={`chatMsg ${message.from}`}>{message.body}</p>
            ))}
          </div>

          {needsContact ? (
            <form
              className="chatContact"
              onSubmit={(event) => {
                event.preventDefault();
                send({ name: details.name, phone: details.phone, email: details.email });
              }}
            >
              <input aria-label="Your name" placeholder="Your name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
              <input aria-label="Phone" placeholder="Phone" inputMode="tel" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
              <input aria-label="Email" placeholder="Email" type="email" value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />
              <button type="submit" disabled={sending || (!details.phone.trim() && !details.email.trim())}>Send my details</button>
            </form>
          ) : null}

          <form
            className="chatInput"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <textarea
              aria-label="Your message"
              placeholder="Type your message…"
              rows={2}
              maxLength={1000}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
            />
            <button type="submit" disabled={sending || !draft.trim()}>{sending ? "…" : "Send"}</button>
          </form>
          {error ? <p className="chatError">{error}</p> : null}
          <p className="chatNote">
            Messages go to our team. See our <a href="/privacy-policy">privacy policy</a>.
          </p>
        </section>
      ) : (
        <button type="button" className="chatBubble" onClick={openChat} aria-label="Chat with us">
          💬 Chat with us{unread ? <span className="chatUnread">{unread}</span> : null}
        </button>
      )}
    </div>
  );
}
