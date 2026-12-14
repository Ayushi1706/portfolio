# Ayushi Singh | 3D Portfolio

A space-themed 3D portfolio (Three.js, scroll fly-through, 3D skill sphere, loading screen) with a Node/Express backend for the Contact form.

## Structure
```
public/index.html   the whole front end (3D scene, loader, contact form)
server.js           Express server + POST /api/contact (Nodemailer)
.env.example        copy to .env and fill in
```

## Run locally
1. Install Node.js 18 or newer.
2. `npm install`
3. `cp .env.example .env` and fill in your SMTP details.
   For Gmail: turn on 2-Step Verification, then create an App Password at myaccount.google.com/apppasswords and use it as `SMTP_PASS`.
4. `npm start` and open http://localhost:3000

## Contact form behaviour
- Messages are emailed to `MAIL_TO` with a reply-to set to the visitor.
- Protection: input validation, a hidden honeypot field, 5 messages per 15 minutes per IP, and security headers (helmet).
- If the page is hosted without this backend (for example plain static hosting), the form falls back to opening the visitor's email app.

## Deploy
1. Put the folder on GitHub (the `.gitignore` keeps `.env` out).
2. On render.com: New > Web Service > pick the repo. Build command `npm install`, start command `npm start`.
3. Add environment variables: `MAIL_TO` and `RESEND_API_KEY` (see below).
4. Deploy, then open your `onrender.com` URL.

Important: Render's free plan blocks SMTP ports (25, 465, 587), so Gmail SMTP will time out there. Use the Resend option, which sends over HTTPS and works on any plan:
- Sign up at resend.com with the same email as `MAIL_TO`, create an API key and set it as `RESEND_API_KEY`.
- Without a verified domain Resend only delivers to your own sign-up email, which is exactly what a contact form needs.

Railway, Fly.io and similar hosts also work. Vercel or Netlify static hosting serves the page but not the Node server. Free Render services sleep when idle, so the first visit can take a while to wake.

## Customise
- Photo: in `public/index.html`, replace the `AS` initials inside `.photo` with an `<img>`.
- Project links: replace the three `https://github.com/Ayushi1706` links in the Projects sections with your repo or live URLs.
- Colours and text live at the top of the CSS and in the HTML sections.
