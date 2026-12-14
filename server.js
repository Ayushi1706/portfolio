require("dotenv").config();
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const nodemailer = require("nodemailer");

const app = express();
app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
    },
  },
}));
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_TO } = process.env;
const { RESEND_API_KEY, RESEND_FROM } = process.env;
const useResend = Boolean(RESEND_API_KEY);
// Trim spaces and stray quotes that often sneak into hosting dashboards.
const stripEnv = (v) => String(v || "").trim().replace(/^["']+|["']+$/g, "").trim();
const TO = stripEnv(MAIL_TO) || stripEnv(SMTP_USER);
const mailReady = Boolean(TO) && (useResend || Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS));
const transporter = !useResend && mailReady
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 465,
      secure: (Number(SMTP_PORT) || 465) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages. Please try again in a few minutes." },
});

const clean = (v, max) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

app.get("/api/health", (_req, res) => res.json({ ok: true, mail: mailReady }));

app.post("/api/contact", limiter, async (req, res) => {
  const { name, email, message, website } = req.body || {};
  // Honeypot: real visitors never fill this hidden field.
  if (website) return res.json({ ok: true });

  const n = clean(name, 80);
  const e = clean(email, 120);
  const m = String(message ?? "").trim().slice(0, 2000);
  if (!n) return res.status(400).json({ error: "Please enter your name." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return res.status(400).json({ error: "Please enter a valid email." });
  if (m.length < 10) return res.status(400).json({ error: "Message must be at least 10 characters." });

  if (!mailReady) {
    console.warn("Mail is not configured (need MAIL_TO plus RESEND_API_KEY or SMTP settings). Message from %s <%s>:\n%s", n, e, m);
    return res.status(503).json({ error: "Contact form is not set up yet. Please email me directly." });
  }
  try {
    const subject = `Portfolio message from ${n}`;
    const text = `Name: ${n}\nEmail: ${e}\n\n${m}`;
    if (useResend) {
      // HTTPS API (port 443): works on free hosts that block SMTP ports.
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${stripEnv(RESEND_API_KEY)}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: RESEND_FROM || "Portfolio <onboarding@resend.dev>",
          to: [TO],
          reply_to: e,
          subject,
          text,
        }),
      });
      if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
    } else {
      await transporter.sendMail({
        from: `"Portfolio" <${SMTP_USER}>`,
        to: TO,
        replyTo: `"${n.replace(/"/g, "")}" <${e}>`,
        subject,
        text,
      });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error("Mail error:", err.message);
    res.status(500).json({ error: "Could not send the message. Please try again later." });
  }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Portfolio running at http://localhost:${port}`));
