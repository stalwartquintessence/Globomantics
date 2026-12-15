# Inquiries to your Gmail

When a visitor sends the inquiry form, the details arrive in your Gmail inbox. No other email service is involved. The sending is done by a small Google Apps Script that runs **in your own Google account**:

```
visitor's browser ──POST──▶ your Apps Script (in your Google account) ──▶ your Gmail inbox
```

- **Your address stays private.** It isn't in the website's code. The script sends to the account it runs as, and only to that account, so nobody can use it to email anyone else.
- **Replying is easy.** Each email's Reply-To is the visitor, so pressing Reply in Gmail answers them directly. They'll see your address only once you reply.
- **Bots are filtered out.** A hidden "honeypot" field catches bots, and the script sends at most 10 emails a minute, so a flood of fake requests can't use up your Gmail allowance (about 100 script emails a day on a personal account).

## Setup (about 5 minutes)

1. Go to [script.google.com](https://script.google.com) while signed in to the Gmail account that should receive inquiries. Click **New project**, then rename it (top left) to *Globomantics inquiries*.
2. Replace everything in `Code.gs` with the contents of [`Code.gs`](Code.gs) from this folder, and save.
3. *(Recommended)* Open **Project Settings** (the gear icon) and tick **Show "appsscript.json" manifest file in editor**. Back in the editor, replace that file's contents with [`appsscript.json`](appsscript.json) and save. This limits the script to two permissions, sending email as you and seeing your email address, and sets the web-app options used below.
4. Click **Deploy → New deployment**, choose the type **Web app**, and set:
   - **Execute as:** Me
   - **Who has access:** Anyone

   Then click **Deploy**.
5. Google asks you to **authorize** the script. Because it's your own script and not a published app, you'll see *"Google hasn't verified this app"*. Click **Advanced → Go to Globomantics inquiries (unsafe) → Allow**. The permissions should be *send email as you* and *see your primary email address*, nothing more.
6. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/…/exec`. Open it in a browser tab: you should see `{"ok":true,"service":"globomantics-inquiries"}`.
7. In GitHub, open the repository's **Settings → Secrets and variables → Actions → Variables** and add a **repository variable**:
   - Name: `VITE_INQUIRY_URL`
   - Value: the Web app URL from step 6

   It's a variable, not a secret, because the URL is included in the public site. That's fine: it can only email you.
8. Redeploy the site: **Actions → Deploy to GitHub Pages → Run workflow**, or push any change to `main`.
9. Send yourself a test inquiry from any house page on the live site.

For local development, put the same URL in `.env.local` (copy `.env.example`).

## Changing the script later

Edit `Code.gs`, then go to **Deploy → Manage deployments → ✏️ Edit**, set **Version** to *New version*, and click **Deploy**. The URL stays the same, so nothing on the website needs to change.

## Troubleshooting

- **The form says "could not be sent".** Open the Web app URL in a browser: it should show `{"ok":true,…}`. If Google asks you to sign in, step 4's **Who has access** isn't set to *Anyone*.
- **No email arrives.** In the Apps Script editor, open **Executions** to see each request and any error. If you've hit the daily sending limit, it resets after 24 hours.
- **Inquiries land in a busy inbox.** They come from your own address, with the subject *New inquiry: …*. A Gmail filter on that subject can label them or skip the inbox.
