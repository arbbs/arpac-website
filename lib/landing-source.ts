// Where this visitor came from, worked out once when they land on the site
// and kept in memory while they move between pages (no cookies or storage).
// A TikTok bio link such as https://www.ar-bookkeeping.com/?utm_source=tiktok
// (or ?from=tiktok) is recognised even though the TikTok app sends no
// referrer, so the visit alert and the enquiry both say "TikTok".

// [link tag, referrer host, label, referrer sent with the visit alert]
const LABELS: [RegExp, RegExp, string, string][] = [
  [/^(tiktok|tt)$/i, /(^|\.)tiktok\.com$/, "TikTok", "https://www.tiktok.com/"],
  [/^(facebook|fb)$/i, /(^|\.)(facebook|fb)\.com$/, "Facebook", "https://www.facebook.com/"],
  [/^(instagram|ig)$/i, /(^|\.)instagram\.com$/, "Instagram", "https://www.instagram.com/"],
  [/^linkedin$/i, /(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, "LinkedIn", "https://www.linkedin.com/"],
  [/^(whatsapp|wa)$/i, /(^|\.)whatsapp\.com$|(^|\.)wa\.me$/, "WhatsApp", "https://wa.me/"],
];

type Landing = { label: string; referrer: string };
let landing: Landing | null = null;

function work(): Landing {
  const params = new URLSearchParams(window.location.search);
  const tag = (params.get("utm_source") || params.get("from") || "").trim();
  if (tag) {
    const known = LABELS.find(([re]) => re.test(tag));
    if (known) return { label: known[2], referrer: known[3] };
    return { label: tag.slice(0, 60), referrer: document.referrer };
  }
  if (document.referrer) {
    try {
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (!/(^|\.)ar-bookkeeping\.com$/.test(host)) {
        const known = LABELS.find(([, hostRe]) => hostRe.test(host));
        return { label: known ? known[2] : host, referrer: document.referrer };
      }
    } catch {
      // not a URL: treat as direct
    }
  }
  return { label: "direct", referrer: "" };
}

/** The visitor's landing source; the first call (on landing) fixes it for the visit. */
export function landingSource(): Landing {
  if (!landing) landing = work();
  return landing;
}
