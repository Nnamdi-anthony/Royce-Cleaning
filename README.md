# CleanQuote — Deployment Guide

This project is a static cleaning-quote wizard (`index.html`) plus one Vercel
serverless function (`api/submit-quote.js`) that sends two emails when a
customer confirms their booking on Step 7:

1. A confirmation email **to the customer**
2. A "new booking" notification email **to you**

No framework, no database, no build step. Vercel auto-detects `/api/*.js`
files as serverless functions.

---

## 1. Create a Resend account (the email service)

1. Go to https://resend.com and sign up (free tier: 100 emails/day, 3,000/month).
2. Go to **API Keys** → create a new key → copy it. You'll need this as `RESEND_API_KEY`.
3. **Important — sandbox limitation:** until you verify your own domain in Resend,
   you can only send FROM `onboarding@resend.dev`, and Resend will only deliver
   to the email address on your own Resend account. That's fine for testing the
   flow end-to-end, but real customers won't receive emails until you verify a domain
   (Step 5 below).

If you'd rather use Gmail/SMTP or another provider instead of Resend, the only
file that needs to change is `api/submit-quote.js` — everything else stays the same.

---

## 2. Get the project onto GitHub

```bash
cd scrublab-vercel
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/scrublab-clone.git
git push -u origin main
```

(Create the empty repo on GitHub first if you haven't.)

---

## 3. Import the project into Vercel

1. Go to https://vercel.com/new
2. Import the GitHub repo you just pushed.
3. Framework preset: leave as **Other** (no build command needed).
4. Before deploying, add Environment Variables (see next step).

---

## 4. Set environment variables in Vercel

In the import screen (or later under **Project → Settings → Environment Variables**), add:

| Key | Value |
|---|---|
| `RESEND_API_KEY` | the key from step 1 |
| `BUSINESS_NOTIFICATION_EMAIL` | your email — where new booking alerts go |
| `FROM_EMAIL` | `onboarding@resend.dev` for now (see step 5 for production) |

Click **Deploy**.

---

## 5. (For real customers) Verify a sending domain

Sandbox mode only lets you email yourself. To actually email customers:

1. In Resend, go to **Domains** → **Add Domain** → enter a domain you own (e.g. `yourbusiness.com`).
2. Resend gives you DNS records (SPF, DKIM) — add these in your domain registrar's DNS settings.
3. Wait for verification (usually a few minutes to a few hours).
4. Update `FROM_EMAIL` in Vercel to something like `quotes@yourbusiness.com`.
5. Redeploy (Vercel → Deployments → Redeploy), or it picks up automatically on the next git push.

If you manage a client's domain already (since you handle domain/hosting work),
you can add these DNS records the same way you'd add any TXT/CNAME record.

---

## 6. Test it

1. Visit `https://your-project.vercel.app/` (or `/quote`, which is also wired up).
2. Go through all 8 steps.
3. On Step 7, submit with a real email address.
4. Check:
   - The customer inbox for the confirmation email
   - Your own inbox (`BUSINESS_NOTIFICATION_EMAIL`) for the new booking alert
5. If something fails, check **Vercel → your project → Deployments → \[latest] → Functions → submit-quote** for logs — errors from Resend will show up there.

---

## 7. Local testing (optional)

```bash
npm install -g vercel
cd scrublab-vercel
cp .env.example .env.local   # then fill in real values
vercel dev
```

This runs the static site + the API function locally at `http://localhost:3000`.

---

## Customizing pricing or emails later

- Pricing logic lives in `calcQuote()` inside `index.html`.
- Email content/wording lives in `buildCustomerEmail()` and `buildBusinessEmail()`
  inside `api/submit-quote.js`.
- Services, add-ons, and access options are defined as plain arrays near the
  top of `index.html` (`SERVICES`, `ADDONS`, `ACCESS_OPTIONS`) — add or edit
  entries there and the UI updates automatically.

## What this does NOT include yet (for a future pass, if you want it)

- A database to store bookings (currently nothing is persisted — only emails are sent)
- A calendar/admin view of bookings
- Payment collection
- SMS reminders

Happy to build any of these next if you want to go further.
