const path = require('path');
const express = require('express');
const helmet = require('helmet');
const dotenv = require('dotenv');
const nodemailer = require('nodemailer');
const { nanoid } = require('nanoid');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

const PORT = Number(process.env.PORT || 3000);
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'irishkimpanuncioavila@gmail.com';


const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_FROM = process.env.SMTP_FROM || SMTP_USER;
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';

app.use(helmet());

app.use(express.json({ limit: '256kb' }));

const publicDir = path.join(__dirname, '..');
const staticDir = path.join(publicDir);


app.use(express.static(staticDir, { extensions: ['html'] }));

function createTransport() {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
}

app.get('/', (req, res) => {

  const indexPath = path.join(publicDir, 'index.html');
  const fs = require('fs');
  const html = fs.readFileSync(indexPath, 'utf8');

  const contactEmailLiteral = JSON.stringify(CONTACT_EMAIL || 'you@example.com');

  const replaced = html.replace(
    /<script id="portfolio-contact-email" type="application\/json">[\s\S]*?<\/script>/i,
    `<script id="portfolio-contact-email" type="application/json">${contactEmailLiteral}</script>`
  );

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(replaced);
});

app.post('/api/contact', async (req, res) => {
  const id = nanoid();

  try {
    const { name, email, subject, message } = req.body || {};

    // Basic validation
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Name is required.' });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(String(email))) {
      return res.status(400).json({ error: 'A valid email is required.' });
    }

   
    if (!CONTACT_EMAIL) {
      return res.status(500).json({ error: 'Server is not configured: EMAIL missing.' });
    }

    const transport = createTransport();
    if (!transport) {
      const missing = [];
      if (!SMTP_HOST) missing.push('SMTP_HOST');
      if (!SMTP_USER) missing.push('SMTP_USER');
      if (!SMTP_PASS) missing.push('SMTP_PASS');

      return res.status(500).json({
        error: `SMTP not configured. Please set: ${missing.join(', ') || 'SMTP_*'} in server/.env (use a Gmail App Password).`
      });
    }

    const safeSubject = subject && String(subject).trim().length ? String(subject).trim() : '(no subject)';
    const safeMessage = message && String(message).trim().length ? String(message).trim() : '(no message)';

    const mail = {
      from: SMTP_FROM,
      to: CONTACT_EMAIL,
      subject: `[Portfolio] ${safeSubject} (${id})`,
      text: [
        `You received a new message from your portfolio website.`,
        ``,
        `Name: ${name}`,
        `Email: ${email}`,
        `Subject: ${safeSubject}`,
        ``,
        safeMessage,
        ``,
        `Message ID: ${id}`
      ].join('\n'),
      replyTo: email
    };

    await transport.sendMail(mail);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[contact error]', err);
    return res.status(500).json({ error: 'Failed to send message.' });
  }
});

app.use((req, res) => {
  res.status(404).send('Not found');
});

app.listen(PORT, () => {
  console.log(`Portfolio site server running at http://localhost:${PORT}`);
});

