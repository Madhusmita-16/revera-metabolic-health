/**
 * REVERA METABOLIC HEALTH — Static Server + Discovery Call & Contact API
 * Zero-dependency Node.js server with persistent JSON storage, slot availability,
 * double-booking prevention, contact inquiry storage, and optional SMTP hook.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');

const SERVICE_CATALOG = {
  'Clinical Nutrition & Lifestyle Management': [
    'Diabetes & Blood Sugar Management',
    'PCOS / PCOD Nutrition Management',
    'Cholesterol & Dyslipidemia Management',
    'Gut Health & Digestive Wellness',
    'Personalised Weight Management',
    'Thyroid Health & Nutrition Management'
  ],
  'Sports Therapy & Rehabilitation': [
    'Injury Rehabilitation',
    'Injury Prevention & Prehabilitation',
    'Pain & Musculoskeletal Care',
    'Functional Movement & Mobility Support'
  ]
};

const VALID_GENDERS = ['Female', 'Male', 'Non-binary / Other', 'Prefer not to say'];

const TIME_SLOTS = [
  '10:00 AM IST',
  '10:30 AM IST',
  '11:00 AM IST',
  '11:30 AM IST',
  '12:00 PM IST',
  '12:30 PM IST',
  '01:00 PM IST',
  '01:30 PM IST',
  '02:00 PM IST',
  '02:30 PM IST',
  '03:00 PM IST',
  '03:30 PM IST',
  '04:00 PM IST',
  '04:30 PM IST',
  '05:00 PM IST',
  '05:30 PM IST',
  '06:00 PM IST',
  '06:30 PM IST',
  '07:00 PM IST'
];

const CONSULTATION_MODES = [
  'Google Meet',
  'Phone Call',
  'WhatsApp Call',
  'In-Person Consultation'
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

let dbLock = Promise.resolve();
function withDbLock(fn) {
  const next = dbLock.then(fn, fn);
  dbLock = next.catch(() => {});
  return next;
}

function ensureJsonFile(filePath, defaultObj) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultObj, null, 2), 'utf8');
  }
}

function readJsonFile(filePath, rootKey) {
  ensureJsonFile(filePath, { [rootKey]: [] });
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw || `{"${rootKey}":[]}`);
  if (!Array.isArray(parsed[rootKey])) parsed[rootKey] = [];
  return parsed;
}

function writeJsonFile(filePath, data) {
  ensureJsonFile(filePath, data);
  const tmp = filePath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function todayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeText(val, maxLen = 500) {
  return String(val || '').trim().slice(0, maxLen);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 32768) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

async function sendEmailIfConfigured({ to, replyTo, subject, text }) {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass || !to) {
    return 'not_configured';
  }
  try {
    const nodemailer = require('nodemailer');
    const port = Number(process.env.SMTP_PORT) || 587;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
    const from = process.env.SMTP_FROM || `"REVERA Metabolic Health" <${user}>`;
    await transporter.sendMail({
      from,
      to,
      replyTo: replyTo || undefined,
      subject,
      text
    });
    return 'sent';
  } catch (err) {
    console.error('Email notification skipped:', err.message);
    return 'skipped';
  }
}

async function handleApi(req, res, urlObj) {
  if (req.method === 'GET' && urlObj.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'revera-api' });
  }

  if (req.method === 'GET' && urlObj.pathname === '/api/availability') {
    const date = sanitizeText(urlObj.searchParams.get('date'), 16);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayLocalISO()) {
      return sendJson(res, 400, { error: 'Please select today or a valid future date.' });
    }

    return withDbLock(() => {
      const db = readJsonFile(BOOKINGS_FILE, 'bookings');
      const taken = new Set(
        db.bookings
          .filter((b) => b.date === date && b.status !== 'cancelled')
          .map((b) => b.timeSlot)
      );
      const slots = TIME_SLOTS.map((time) => ({
        time,
        available: !taken.has(time)
      }));
      return sendJson(res, 200, { date, slots });
    });
  }

  if (req.method === 'POST' && urlObj.pathname === '/api/bookings') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const fullName = sanitizeText(body.fullName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const ageNum = Number(body.age);
    const gender = sanitizeText(body.gender, 40);
    const category = sanitizeText(body.category, 100);
    const subService = sanitizeText(body.subService, 120);
    const concern = sanitizeText(body.concern || body.goals, 1200);
    const date = sanitizeText(body.date, 16);
    const timeSlot = sanitizeText(body.timeSlot, 32);
    const consultationMode = sanitizeText(body.consultationMode, 40);
    const privacyConsent = body.privacyConsent === true;

    if (fullName.length < 2) {
      return sendJson(res, 400, { error: 'Full name is required.', field: 'fullName' });
    }
    if (phone.replace(/\D/g, '').length < 8) {
      return sendJson(res, 400, { error: 'Valid phone or WhatsApp number is required.', field: 'phone' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Valid email address is required.', field: 'email' });
    }
    if (!Number.isFinite(ageNum) || ageNum < 10 || ageNum > 110) {
      return sendJson(res, 400, { error: 'Please enter a valid age (10–110 years).', field: 'age' });
    }
    if (!VALID_GENDERS.includes(gender)) {
      return sendJson(res, 400, { error: 'Please select a gender option.', field: 'gender' });
    }
    if (!SERVICE_CATALOG[category]) {
      return sendJson(res, 400, { error: 'Please select a valid primary concern category.', field: 'category' });
    }
    if (!SERVICE_CATALOG[category].includes(subService)) {
      return sendJson(res, 400, { error: 'Please select a valid service focus.', field: 'subService' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayLocalISO()) {
      return sendJson(res, 400, { error: 'Please select today or a future date.', field: 'date' });
    }
    if (!TIME_SLOTS.includes(timeSlot)) {
      return sendJson(res, 400, { error: 'Please choose a valid time slot.', field: 'timeSlot' });
    }
    if (!privacyConsent) {
      return sendJson(res, 400, { error: 'Privacy Policy consent is required.', field: 'privacyConsent' });
    }

    const createdBooking = await withDbLock(() => {
      const db = readJsonFile(BOOKINGS_FILE, 'bookings');
      const conflict = db.bookings.some(
        (b) => b.date === date && b.timeSlot === timeSlot && b.status !== 'cancelled'
      );
      if (conflict) {
        return null;
      }

      const booking = {
        id: crypto.randomUUID(),
        bookingRef: 'REV-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        status: 'reserved',
        fullName,
        email,
        phone,
        age: Math.round(ageNum),
        gender,
        category,
        subService,
        concern: concern || null,
        date,
        timeSlot,
        consultationMode: consultationMode || 'Online Consultation',
        privacyConsent: true,
        createdAt: new Date().toISOString()
      };

      db.bookings.push(booking);
      writeJsonFile(BOOKINGS_FILE, db);
      return booking;
    });

    if (!createdBooking) {
      return sendJson(res, 409, {
        error: 'That time slot has just been reserved. Please select another available time.',
        field: 'timeSlot'
      });
    }

    const notifyTo = process.env.NOTIFY_EMAIL || process.env.SMTP_USER;
    const practiceEmailStatus = await sendEmailIfConfigured({
      to: notifyTo,
      replyTo: createdBooking.email,
      subject: `New Discovery Call Booking: ${createdBooking.fullName} (${createdBooking.bookingRef})`,
      text: [
        `New Free Discovery Call Booking — REVERA Metabolic Health`,
        `=======================================================`,
        `Reference ID: ${createdBooking.bookingRef}`,
        `Full Name:    ${createdBooking.fullName}`,
        `Phone:        ${createdBooking.phone}`,
        `Email:        ${createdBooking.email}`,
        `Age:          ${createdBooking.age}`,
        `Gender:       ${createdBooking.gender}`,
        `Category:     ${createdBooking.category}`,
        `Service:      ${createdBooking.subService}`,
        `Date:         ${createdBooking.date}`,
        `Time Slot:    ${createdBooking.timeSlot}`,
        `Concern:      ${createdBooking.concern || 'Not specified'}`,
        `Submitted At: ${createdBooking.createdAt}`
      ].join('\n')
    });

    const clientEmailStatus = await sendEmailIfConfigured({
      to: createdBooking.email,
      replyTo: notifyTo,
      subject: `REVERA Discovery Call Reserved (${createdBooking.bookingRef})`,
      text: [
        `Hello ${createdBooking.fullName},`,
        '',
        `Your complimentary Discovery Call slot has been reserved with REVERA Metabolic Health.`,
        `Reference: ${createdBooking.bookingRef}`,
        `Category: ${createdBooking.category}`,
        `Service Focus: ${createdBooking.subService}`,
        `Date: ${createdBooking.date}`,
        `Time Slot: ${createdBooking.timeSlot}`,
        '',
        `We will connect with you shortly. If you have questions, reply to this email or reach us at +91 77509 16169.`,
        '',
        `REVERA Metabolic Health — Turning Risk Into Resilience.`
      ].join('\n')
    });

    return sendJson(res, 201, {
      ok: true,
      bookingRef: createdBooking.bookingRef,
      category: createdBooking.category,
      subService: createdBooking.subService,
      date: createdBooking.date,
      timeSlot: createdBooking.timeSlot,
      emailStatus: practiceEmailStatus === 'sent' ? 'sent' : clientEmailStatus
    });
  }

  if (req.method === 'POST' && urlObj.pathname === '/api/contact') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const fullName = sanitizeText(body.fullName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const subject = sanitizeText(body.subject, 120);
    const message = sanitizeText(body.message, 2000);
    const privacyConsent = body.privacyConsent === true;

    if (fullName.length < 2) {
      return sendJson(res, 400, { error: 'Full name is required.', field: 'fullName' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Valid email address is required.', field: 'email' });
    }
    if (phone.replace(/\D/g, '').length < 8) {
      return sendJson(res, 400, { error: 'Valid phone number is required.', field: 'phone' });
    }
    if (!subject) {
      return sendJson(res, 400, { error: 'Please select a subject.', field: 'subject' });
    }
    if (message.length < 5) {
      return sendJson(res, 400, { error: 'Please enter your message.', field: 'message' });
    }
    if (!privacyConsent) {
      return sendJson(res, 400, { error: 'Privacy consent is required.', field: 'privacyConsent' });
    }

    const inquiry = await withDbLock(() => {
      const db = readJsonFile(INQUIRIES_FILE, 'inquiries');
      const record = {
        id: crypto.randomUUID(),
        inquiryRef: 'MSG-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        fullName,
        email,
        phone,
        subject,
        message,
        privacyConsent: true,
        createdAt: new Date().toISOString()
      };
      db.inquiries.push(record);
      writeJsonFile(INQUIRIES_FILE, db);
      return record;
    });

    const notifyTo = process.env.NOTIFY_EMAIL || process.env.SMTP_USER || inquiry.email;
    const emailStatus = await sendEmailIfConfigured({
      to: notifyTo,
      replyTo: inquiry.email,
      subject: `REVERA Contact Inquiry (${inquiry.inquiryRef}): ${inquiry.subject}`,
      text: [
        `New Website Contact Inquiry — REVERA Metabolic Health`,
        `====================================================`,
        `Reference: ${inquiry.inquiryRef}`,
        `Name:      ${inquiry.fullName}`,
        `Email:     ${inquiry.email}`,
        `Phone:     ${inquiry.phone}`,
        `Subject:   ${inquiry.subject}`,
        '',
        `Message:`,
        inquiry.message
      ].join('\n')
    });

    return sendJson(res, 201, {
      ok: true,
      inquiryRef: inquiry.inquiryRef,
      emailStatus
    });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

function serveStatic(req, res, urlObj) {
  let reqPath = '/';
  try {
    reqPath = decodeURIComponent(urlObj.pathname);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  if (reqPath === '/') reqPath = '/index.html';

  if (
    reqPath.startsWith('/data') ||
    reqPath.startsWith('/node_modules') ||
    reqPath.startsWith('/scripts') ||
    reqPath.startsWith('/.') ||
    reqPath === '/server.js' ||
    reqPath === '/package.json' ||
    reqPath === '/package-lock.json'
  ) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const safePath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(ROOT_DIR, safePath);

  if (!fullPath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN'
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    handleApi(req, res, urlObj).catch((err) => {
      console.error('API Error:', err);
      sendJson(res, 500, { error: 'Internal server error. Please try again.' });
    });
  } else {
    serveStatic(req, res, urlObj);
  }
});

if (require.main === module) {
  ensureJsonFile(BOOKINGS_FILE, { bookings: [] });
  ensureJsonFile(INQUIRIES_FILE, { inquiries: [] });
  server.listen(PORT, () => {
    console.log(`REVERA Metabolic Health server running at http://localhost:${PORT}`);
  });
}

module.exports = { server, SERVICE_CATALOG, TIME_SLOTS, CONSULTATION_MODES, VALID_GENDERS };
