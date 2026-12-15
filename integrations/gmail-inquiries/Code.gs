/**
 * Globomantics inquiries → your Gmail inbox.
 *
 * This runs in YOUR Google account as a Google Apps Script web app. The
 * website posts the inquiry form here; the script emails it to you. Your
 * address is never in the website: the script sends to the account it
 * runs as (Session.getEffectiveUser()), and only to that account, so the
 * endpoint can't be used to email anyone else.
 *
 * Setup: see README.md in this folder.
 */

const LIMITS = { name: 100, email: 254, message: 2000, house: 200, page: 300 };

// Across all visitors. Consumer Gmail accounts can send ~100 script emails
// a day; this stops a flood of requests from using that up in minutes.
const MAX_PER_MINUTE = 10;

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};

    // Honeypot: a hidden field people never see. Bots fill in every field.
    // Pretend it worked so they don't adapt.
    if (p.website) return json_({ ok: true });

    const name = clean_(p.name, LIMITS.name);
    const email = clean_(p.email, LIMITS.email);
    const message = clean_(p.message, LIMITS.message);
    const house = clean_(p.house, LIMITS.house);
    const page = clean_(p.page, LIMITS.page);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json_({ ok: false, error: "invalid" });
    }
    if (!withinRateLimit_()) {
      return json_({ ok: false, error: "busy" });
    }

    const subject = house ? `New inquiry: ${house}` : "New inquiry";
    const pageLink = /^https:\/\//.test(page) ? page : "";

    const text = [
      `${name} <${email}> sent an inquiry${house ? ` about ${house}` : ""}.`,
      "",
      message || "(no message)",
      "",
      pageLink ? `Listing: ${pageLink}` : "",
      "Reply to this email to answer them directly.",
    ].join("\n");

    const html = `
      <p><strong>${esc_(name)}</strong> &lt;${esc_(email)}&gt; sent an inquiry${
        house ? ` about <strong>${esc_(house)}</strong>` : ""
      }.</p>
      <blockquote style="margin:16px 0;padding:12px 16px;border-left:3px solid #d9472b;background:#f7f7f7;white-space:pre-wrap">${
        esc_(message) || "<em>(no message)</em>"
      }</blockquote>
      ${pageLink ? `<p><a href="${esc_(pageLink)}">Open the listing</a></p>` : ""}
      <p style="color:#5e5e5e">Reply to this email to answer them directly.</p>`;

    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      replyTo: email,
      name: "Globomantics inquiries",
      subject: subject,
      body: text,
      htmlBody: html,
    });
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "server" });
  }
}

// Visiting the URL in a browser shows that the endpoint is up.
function doGet() {
  return json_({ ok: true, service: "globomantics-inquiries" });
}

function withinRateLimit_() {
  const cache = CacheService.getScriptCache();
  const key = "inquiries-" + Math.floor(Date.now() / 60000);
  const count = Number(cache.get(key) || 0);
  if (count >= MAX_PER_MINUTE) return false;
  cache.put(key, String(count + 1), 120);
  return true;
}

function clean_(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
