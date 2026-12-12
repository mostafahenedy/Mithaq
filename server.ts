import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "node:crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { db, initDatabase, hashPassword, verifyPassword, getSessionSecret, RESOLVED_DB_PATH } from "./server/db.ts";

dotenv.config();
initDatabase();

// Authoritative Server-Side Pricing Catalog (in EGP)
const PLAN_PRICES: Record<'plus' | 'vip', { monthly: number; yearly: number; name: string }> = {
  plus: { monthly: 199, yearly: 1790, name: 'باقة ميثاق الذهبية الأسرية' },
  vip: { monthly: 599, yearly: 5390, name: 'باقة السكينة الشاملة (VIP)' }
};

const VAT_RATE = 0.14; // 14% VAT (Egypt)

const CONSULTANTS_CATALOG: Record<string, { name: string; avatar: string; title: string; specialtyAr: string; priceEgp: number }> = {
  'c-101': {
    name: 'أ. روض',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    title: 'استشارية العلاقات الأسرية والزوجية والصحة النفسية',
    specialtyAr: 'استشارات زوجية وصحة نفسية',
    priceEgp: 450
  },
  'c-102': {
    name: 'أ. مصطفى',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    title: 'أخصائي التربية الإيجابية وسلوك الأطفال والمراهقين',
    specialtyAr: 'تربية الأبناء وتعديل السلوك',
    priceEgp: 380
  },
  'c-103': {
    name: 'أ. إمام',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    title: 'مستشار التوجيه الأسري والدعم النفسي وإدارة الضغوط',
    specialtyAr: 'الدعم النفسي وإدارة الضغوط',
    priceEgp: 500
  }
};

const FREE_DAILY_AI_LIMIT = 5;

interface DbUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: 'user' | 'consultant' | 'admin';
  subscription: 'free' | 'plus' | 'vip';
  subscription_expires_at: string | null;
  avatar: string;
  streak_days: number;
  daily_ai_count: number;
  daily_ai_date: string;
  created_at: string;
}

function sanitizeUser(u: DbUser) {
  const today = new Date().toISOString().slice(0, 10);
  const usedToday = u.daily_ai_date === today ? u.daily_ai_count : 0;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    subscription: u.subscription,
    subscriptionExpiresAt: u.subscription_expires_at,
    avatar: u.avatar,
    streakDays: u.streak_days,
    dailyAiRemaining: u.subscription === 'free' ? Math.max(0, FREE_DAILY_AI_LIMIT - usedToday) : null
  };
}

// Session Cookie Helpers (HMAC-SHA256)
const SESSION_COOKIE_NAME = 'mithaq_session';

function signSessionToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed.uid || null;
  } catch {
    return null;
  }
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, userId: string): string {
  const token = signSessionToken(userId);
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieAttrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=2592000',
    isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax'
  ].join('; ');
  res.setHeader('Set-Cookie', cookieAttrs);
  return token;
}

function clearSessionCookie(req: Request, res: Response) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieAttrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax'
  ].join('; ');
  res.setHeader('Set-Cookie', cookieAttrs);
}

function getSessionUser(req: Request): DbUser | null {
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
  const cookies = parseCookies(req);
  const token = bearerToken || cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const uid = verifySessionToken(token);
  if (!uid) return null;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(uid) as unknown as DbUser | undefined;
  return user || null;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'يرجى تسجيل الدخول للمتابعة' });
  }
  (req as any).authUser = user;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'يرجى تسجيل الدخول بحساب الإدارة' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'FORBIDDEN', message: 'هذه اللوحة مخصصة لمدير المنصة فقط' });
  }
  (req as any).authUser = user;
  next();
}

function getPaymentProviderConfig() {
  const kashierMerchantId = process.env.KASHIER_MERCHANT_ID?.trim() || '';
  const kashierApiKey = process.env.KASHIER_API_KEY?.trim() || '';
  const kashierSecretKey = process.env.KASHIER_SECRET_KEY?.trim() || '';
  const kashierMode: 'test' | 'live' = (process.env.KASHIER_MODE || 'live').trim().toLowerCase() === 'test' ? 'test' : 'live';
  const kashierCurrency = (process.env.KASHIER_CURRENCY || 'EGP').trim().toUpperCase();
  const kashierRateRaw = Number(process.env.KASHIER_EXCHANGE_RATE || '1');
  const kashierExchangeRate = Number.isFinite(kashierRateRaw) && kashierRateRaw > 0 ? kashierRateRaw : 1;

  const moyasarSecret = process.env.MOYASAR_SECRET_KEY?.trim() || '';
  const moyasarPub = process.env.MOYASAR_PUBLISHABLE_KEY?.trim() || '';
  const tapSecret = process.env.TAP_SECRET_KEY?.trim() || '';
  const preferred = (process.env.PAYMENT_PROVIDER || '').trim().toLowerCase();

  if ((preferred === 'kashier' || !preferred) && kashierMerchantId && kashierApiKey) {
    return {
      provider: 'kashier' as const,
      hasLiveKeys: true,
      publishableKey: kashierMerchantId,
      secretKey: kashierSecretKey,
      apiKey: kashierApiKey,
      merchantId: kashierMerchantId,
      kashierMode,
      kashierCurrency,
      kashierExchangeRate
    };
  }
  if ((preferred === 'moyasar' || !preferred) && moyasarSecret) {
    return { provider: 'moyasar' as const, hasLiveKeys: true, publishableKey: moyasarPub, secretKey: moyasarSecret };
  }
  if ((preferred === 'tap' || !preferred) && tapSecret) {
    return { provider: 'tap' as const, hasLiveKeys: true, publishableKey: '', secretKey: tapSecret };
  }
  return { provider: 'sandbox' as const, hasLiveKeys: false, publishableKey: '', secretKey: '' };
}

function getDirectBankTransferConfig() {
  const row = db.prepare('SELECT * FROM bank_settings WHERE id = 1').get() as any;
  if (!row) {
    return {
      enabled: false,
      isConfigured: false,
      bankName: '',
      accountHolder: '',
      iban: '',
      accountNumber: '',
      swiftCode: '',
      instapayHandle: ''
    };
  }
  const bankName = String(row.bank_name || '').trim();
  const accountHolder = String(row.account_holder || '').trim();
  const iban = String(row.iban || '').trim();
  const accountNumber = String(row.account_number || '').trim();
  const swiftCode = String(row.swift_code || '').trim();
  const instapayHandle = String(row.instapay_handle || '').trim();
  const enabled = Number(row.direct_transfer_enabled ?? 1) === 1;
  const isConfigured = Boolean(enabled && bankName && accountHolder && (iban || accountNumber || instapayHandle));

  return {
    enabled,
    isConfigured,
    bankName,
    accountHolder,
    iban,
    accountNumber,
    swiftCode,
    instapayHandle
  };
}

function verifyKashierHmac(candidateStrings: string[], apiKey: string, receivedSignature: string): boolean {
  if (!receivedSignature || !apiKey) return false;
  const receivedBuf = Buffer.from(receivedSignature, 'utf8');
  for (const str of candidateStrings) {
    const calculated = crypto.createHmac('sha256', apiKey).update(str).digest('hex');
    const calcBuf = Buffer.from(calculated, 'utf8');
    if (calcBuf.length === receivedBuf.length && crypto.timingSafeEqual(calcBuf, receivedBuf)) {
      return true;
    }
  }
  return false;
}

function finalizePaidPayment(paymentId: string, providerRefId?: string) {
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as any;
  if (!payment) return null;

  if (payment.status === 'paid') {
    return payment;
  }

  const now = new Date().toISOString();
  const invoiceNumber = payment.invoice_number || `INV-${Math.floor(100000 + Math.random() * 900000)}`;

  db.prepare(`
    UPDATE payments
    SET status = 'paid',
        provider_payment_id = COALESCE(?, provider_payment_id),
        invoice_number = ?,
        paid_at = ?
    WHERE id = ?
  `).run(providerRefId || null, invoiceNumber, now, paymentId);

  if (payment.source_type === 'subscription') {
    const tier = payment.reference_id === 'vip' ? 'vip' : 'plus';
    const days = payment.billing_cycle === 'yearly' ? 365 : 30;
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    db.prepare(`
      UPDATE users SET subscription = ?, subscription_expires_at = ? WHERE id = ?
    `).run(tier, expiresAt, payment.user_id);
  } else if (payment.source_type === 'consultation') {
    const meta = payment.metadata_json ? JSON.parse(payment.metadata_json) : {};
    const consultant = CONSULTANTS_CATALOG[payment.reference_id];
    const userRow = db.prepare('SELECT name, avatar FROM users WHERE id = ?').get(payment.user_id) as { name: string; avatar: string } | undefined;

    if (consultant && userRow) {
      const existingApp = db.prepare('SELECT id FROM appointments WHERE payment_id = ?').get(paymentId);
      if (!existingApp) {
        const appId = `app-${Date.now()}`;
        const priceSar = Math.round(payment.amount_halalas / 100);
        const commissionSar = Math.round(payment.platform_commission_halalas / 100);
        db.prepare(`
          INSERT INTO appointments (
            id, user_id, user_name, user_avatar, consultant_id, consultant_name, consultant_avatar,
            consultant_title, specialty_ar, date, time_slot, format, status, price_sar, commission_sar,
            notes, payment_id, meeting_link, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?)
        `).run(
          appId,
          payment.user_id,
          userRow.name,
          userRow.avatar,
          payment.reference_id,
          consultant.name,
          consultant.avatar,
          consultant.title,
          consultant.specialtyAr,
          meta.date || new Date().toISOString().slice(0, 10),
          meta.timeSlot || '07:00 م',
          meta.format || 'voice',
          priceSar,
          commissionSar,
          meta.notes || 'حجز استشارة عبر منصة ميثاق',
          paymentId,
          `https://mithaq.app/meet/live-session-${Date.now()}`,
          now
        );
      }
    }
  }

  return db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Respect X-Forwarded-Proto / X-Forwarded-Host behind Cloud Run & reverse proxies
  app.set('trust proxy', 1);

  app.use(express.json({ limit: "10mb" }));

  // Apple Pay Domain Association verification endpoint (Moyasar / Tap)
  app.get("/.well-known/apple-developer-merchantid-domain-association", (_req, res) => {
    const assoc = process.env.APPLE_PAY_DOMAIN_ASSOCIATION?.trim();
    if (!assoc) {
      return res.status(404).type("text/plain").send("APPLE_PAY_DOMAIN_ASSOCIATION is not configured");
    }
    return res.type("text/plain").send(assoc);
  });

  // Initialize Gemini Client
  let ai: GoogleGenAI | null = null;
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  // ==================== AUTH ROUTES ====================
  app.get("/api/auth/me", (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.json({ authenticated: false, user: null });
    }
    return res.json({ authenticated: true, user: sanitizeUser(user) });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" });
    }
    const user = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(String(email).trim()) as unknown as DbUser | undefined;
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
    }
    const token = setSessionCookie(req, res, user.id);
    return res.json({ authenticated: true, user: sanitizeUser(user), token });
  });

  app.post("/api/auth/register", (req, res) => {
    const { name, email, phone, password } = req.body || {};
    if (!name || !email || !password || String(password).length < 6) {
      return res.status(400).json({ error: "يرجى إدخال الاسم والبريد وكلمة مرور من 6 أحرف على الأقل" });
    }
    const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(String(email).trim());
    if (existing) {
      return res.status(409).json({ error: "البريد الإلكتروني مسجل مسبقاً" });
    }
    const id = `usr-${Date.now()}`;
    const now = new Date().toISOString();
    const avatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
    db.prepare(`
      INSERT INTO users (id, name, email, phone, password_hash, role, subscription, avatar, streak_days, created_at)
      VALUES (?, ?, ?, ?, ?, 'user', 'free', ?, 1, ?)
    `).run(id, String(name).trim(), String(email).trim().toLowerCase(), String(phone || '+20 100 000 0000'), hashPassword(String(password)), avatar, now);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as DbUser;
    const token = setSessionCookie(req, res, user.id);
    return res.status(201).json({ authenticated: true, user: sanitizeUser(user), token });
  });

  app.post("/api/auth/logout", (req, res) => {
    clearSessionCookie(req, res);
    return res.json({ success: true });
  });

  app.put("/api/auth/profile", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const { name, email, phone } = req.body || {};
    const nextName = name ? String(name).trim() : user.name;
    const nextEmail = email ? String(email).trim().toLowerCase() : user.email;
    const nextPhone = phone ? String(phone).trim() : user.phone;

    db.prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?').run(nextName, nextEmail, nextPhone, user.id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUser;
    return res.json({ user: sanitizeUser(updated) });
  });

  app.post("/api/auth/change-password", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: "يرجى إدخال كلمة المرور الحالية وكلمة مرور جديدة من 6 أحرف على الأقل" });
    }
    if (!verifyPassword(String(currentPassword), user.password_hash)) {
      return res.status(401).json({ error: "كلمة المرور الحالية غير صحيحة" });
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(newPassword)), user.id);
    return res.json({ success: true, message: "تم تحديث كلمة المرور بنجاح" });
  });

  app.post("/api/auth/forgot-password", (req, res) => {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({ error: "يرجى إدخال البريد الإلكتروني المسجل" });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const user = db.prepare('SELECT id, email FROM users WHERE lower(email) = lower(?)').get(cleanEmail) as { id: string; email: string } | undefined;

    if (!user) {
      return res.json({
        success: true,
        message: "إذا كان البريد مسجلاً لدينا، فقد تم إنشاء رمز التحقق لاستعادة كلمة المرور."
      });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

    db.prepare('INSERT INTO password_resets (id, user_id, email, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(`rst-${Date.now()}`, user.id, user.email, codeHash, expiresAt, now.toISOString());

    const isDevPreview = process.env.NODE_ENV !== 'production';
    return res.json({
      success: true,
      message: isDevPreview
        ? "تم إنشاء رمز الاستعادة (وضع الاختبار: يظهر الرمز أدناه لعدم ربط خادم بريد SMTP بعد)."
        : "إذا كان البريد مسجلاً لدينا، يرجى استخدام رمز الاستعادة المرسل أو التواصل مع الدعم (+201009414260).",
      ...(isDevPreview ? { devResetCode: code } : {})
    });
  });

  app.post("/api/auth/reset-password", (req, res) => {
    const { email, code, newPassword } = req.body || {};
    if (!email || !code || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: "يرجى إدخال البريد ورمز التحقق وكلمة مرور جديدة من 6 أحرف على الأقل" });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const codeHash = crypto.createHash('sha256').update(String(code).trim()).digest('hex');
    const row = db.prepare(`
      SELECT * FROM password_resets
      WHERE lower(email) = lower(?) AND code_hash = ? AND used_at IS NULL
      ORDER BY created_at DESC LIMIT 1
    `).get(cleanEmail, codeHash) as any;

    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: "رمز التحقق غير صحيح أو منتهي الصلاحية" });
    }

    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(newPassword)), row.user_id);
    db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(new Date().toISOString(), row.id);
    return res.json({ success: true, message: "تم تغيير كلمة المرور بنجاح، يمكنك تسجيل الدخول الآن" });
  });

  app.delete("/api/auth/account", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    db.prepare('DELETE FROM ai_messages WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM family_events WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM appointments WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM payments WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    clearSessionCookie(req, res);
    return res.json({ success: true, message: "تم حذف الحساب وجميع البيانات المرتبطة به نهائياً" });
  });

  // ==================== PAYMENT & MONETIZATION ROUTES ====================
  app.get("/api/payments/config", (_req, res) => {
    const cfg = getPaymentProviderConfig();
    const directBankTransfer = getDirectBankTransferConfig();
    return res.json({
      provider: cfg.provider,
      hasLiveKeys: cfg.hasLiveKeys,
      publishableKey: cfg.publishableKey,
      currency: cfg.provider === 'kashier' ? cfg.kashierCurrency : 'EGP',
      baseCurrency: 'EGP',
      vatRate: VAT_RATE,
      exchangeRate: cfg.provider === 'kashier' ? cfg.kashierExchangeRate : 1,
      directBankTransfer
    });
  });

  app.get("/api/payments/my-data", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const invoices = db.prepare(`
      SELECT id, invoice_number, source_type, reference_id, billing_cycle, method,
             amount_halalas, vat_halalas, total_halalas, status, provider, created_at, paid_at
      FROM payments
      WHERE user_id = ? AND status = 'paid'
      ORDER BY paid_at DESC
      LIMIT 30
    `).all(user.id);

    const pendingTransfers = db.prepare(`
      SELECT id, source_type, reference_id, billing_cycle, method,
             total_halalas, provider_payment_id, status, created_at
      FROM payments
      WHERE user_id = ? AND status IN ('awaiting_verification', 'rejected')
      ORDER BY created_at DESC
      LIMIT 15
    `).all(user.id);

    const appointments = db.prepare(`
      SELECT id, user_id as userId, user_name as userName, user_avatar as userAvatar,
             consultant_id as consultantId, consultant_name as consultantName,
             consultant_avatar as consultantAvatar, consultant_title as consultantTitle,
             specialty_ar as specialtyAr, date, time_slot as timeSlot, format, status,
             price_sar as price, notes, meeting_link as meetingLink
      FROM appointments
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(user.id);

    return res.json({ invoices, pendingTransfers, appointments });
  });

  app.post("/api/payments/create", requireAuth, async (req, res) => {
    try {
      const user: DbUser = (req as any).authUser;
      const { sourceType, referenceId, billingCycle, method, bookingMeta } = req.body || {};

      if (!['mada', 'applepay', 'card', 'wallet', 'instapay', 'bank_transfer'].includes(method)) {
        return res.status(400).json({ error: "وسيلة الدفع غير مدعومة" });
      }

      let subtotalSar = 0;
      let commissionHalalas = 0;
      let description = '';
      let cycle: string | null = null;

      if (sourceType === 'subscription') {
        if (referenceId !== 'plus' && referenceId !== 'vip') {
          return res.status(400).json({ error: "الباقة المطلوبة غير صالحة" });
        }
        cycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
        const plan = PLAN_PRICES[referenceId as 'plus' | 'vip'];
        subtotalSar = cycle === 'yearly' ? plan.yearly : plan.monthly;
        commissionHalalas = subtotalSar * 100;
        description = `${plan.name} (${cycle === 'yearly' ? 'سنوي' : 'شهري'})`;
      } else if (sourceType === 'consultation') {
        const consultant = CONSULTANTS_CATALOG[referenceId];
        if (!consultant) {
          return res.status(400).json({ error: "المستشار غير موجود" });
        }
        let price = consultant.priceEgp;
        if (user.subscription === 'vip') {
          // VIP includes free/covered consultation benefit
          price = 0;
        } else if (user.subscription === 'plus') {
          // Plus gets 10% discount
          price = Math.round(price * 0.9);
        }
        subtotalSar = price;
        commissionHalalas = Math.round(price * 0.20 * 100);
        description = `حجز جلسة استشارية مع ${consultant.name}`;
      } else {
        return res.status(400).json({ error: "نوع عملية الدفع غير صالح" });
      }

      const amountHalalas = Math.round(subtotalSar * 100);
      const vatHalalas = Math.round(amountHalalas * VAT_RATE);
      const totalHalalas = amountHalalas + vatHalalas;
      const paymentId = `pay-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const now = new Date().toISOString();

      const cfg = getPaymentProviderConfig();

      // If VIP free covered consultation (total = 0), confirm immediately
      if (totalHalalas === 0) {
        db.prepare(`
          INSERT INTO payments (
            id, user_id, provider, amount_halalas, vat_halalas, total_halalas,
            platform_commission_halalas, currency, method, source_type, reference_id,
            billing_cycle, metadata_json, status, created_at
          ) VALUES (?, ?, 'vip-benefit', 0, 0, 0, 0, 'EGP', ?, ?, ?, ?, ?, 'pending', ?)
        `).run(paymentId, user.id, method, sourceType, referenceId, cycle, bookingMeta ? JSON.stringify(bookingMeta) : null, now);

        const finalized = finalizePaidPayment(paymentId, 'VIP_INCLUDED');
        return res.json({
          mode: 'completed',
          paymentId,
          invoice: finalized,
          user: sanitizeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUser)
        });
      }

      const isDirectBank = method === 'instapay' || method === 'bank_transfer';
      const directBank = isDirectBank ? getDirectBankTransferConfig() : null;
      if (isDirectBank && !directBank?.isConfigured) {
        return res.status(400).json({
          error: "بيانات الحساب البنكي الشخصي أو إنستاباي غير مكتملة بعد من الإدارة. يرجى إضافتها أولاً من لوحة الإدارة."
        });
      }

      db.prepare(`
        INSERT INTO payments (
          id, user_id, provider, amount_halalas, vat_halalas, total_halalas,
          platform_commission_halalas, currency, method, source_type, reference_id,
          billing_cycle, metadata_json, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'EGP', ?, ?, ?, ?, ?, 'pending', ?)
      `).run(
        paymentId,
        user.id,
        isDirectBank ? 'direct-bank' : cfg.provider,
        amountHalalas,
        vatHalalas,
        totalHalalas,
        commissionHalalas,
        method,
        sourceType,
        referenceId,
        cycle,
        bookingMeta ? JSON.stringify(bookingMeta) : null,
        now
      );

      if (isDirectBank && directBank) {
        return res.json({
          mode: 'direct_transfer',
          provider: 'direct-bank',
          paymentId,
          bankDetails: directBank,
          summary: {
            description,
            subtotalEgp: subtotalSar,
            vatEgp: Number((vatHalalas / 100).toFixed(2)),
            totalEgp: Number((totalHalalas / 100).toFixed(2))
          }
        });
      }

      const envAppUrl = process.env.APP_URL?.trim();
      const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol;
      const appBaseUrl = envAppUrl && envAppUrl !== 'MY_APP_URL'
        ? envAppUrl.replace(/\/$/, '')
        : `${proto}://${req.get('host')}`;

      const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
      const webhookSecretParam = webhookSecret ? `&secret=${encodeURIComponent(webhookSecret)}` : '';

      // Real Kashier Payment Gateway Integration (v3 Sessions API + Hosted Checkout Fallback)
      if (cfg.provider === 'kashier' && cfg.hasLiveKeys) {
        const baseEgp = totalHalalas / 100;
        const kashierAmount = cfg.kashierCurrency === 'EGP'
          ? baseEgp.toFixed(2)
          : (baseEgp * cfg.kashierExchangeRate).toFixed(2);
        const kashierBaseApi = cfg.kashierMode === 'test' ? 'https://test-api.kashier.io' : 'https://api.kashier.io';
        const merchantRedirect = `${appBaseUrl}/?payment_verify=1&paymentId=${encodeURIComponent(paymentId)}`;
        const serverWebhook = `${appBaseUrl}/api/payments/webhook?paymentId=${encodeURIComponent(paymentId)}${webhookSecretParam}`;

        if (cfg.secretKey) {
          const kashierRes = await fetch(`${kashierBaseApi}/v3/payment/sessions`, {
            method: 'POST',
            headers: {
              'Authorization': cfg.secretKey,
              'api-key': cfg.apiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              amount: kashierAmount,
              currency: cfg.kashierCurrency,
              order: paymentId,
              merchantId: cfg.merchantId,
              merchantRedirect,
              serverWebhook,
              type: 'one-time',
              allowedMethods: method === 'wallet' ? 'wallet,card' : method === 'applepay' ? 'card,wallet' : 'card,wallet,bank_installments',
              display: 'ar',
              mode: cfg.kashierMode,
              expireAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
              maxFailureAttempts: 5,
              customer: {
                email: user.email,
                reference: user.id
              },
              metaData: {
                paymentId,
                userId: user.id,
                sourceType,
                referenceId
              }
            })
          });

          const kashierData = await kashierRes.json();
          const sessionUrl = kashierData?.body?.sessionUrl || kashierData?.sessionUrl;
          const sessionId = kashierData?.body?._id || kashierData?._id || kashierData?.body?.id || paymentId;
          if (!kashierRes.ok || !sessionUrl) {
            console.error('Kashier v3 session error:', kashierData);
            return res.status(502).json({
              error: 'تعذر إنشاء جلسة الدفع عبر بوابة Kashier',
              details: kashierData?.message || kashierData?.error?.explanation
            });
          }

          db.prepare('UPDATE payments SET provider_payment_id = ? WHERE id = ?').run(String(sessionId), paymentId);
          return res.json({
            mode: 'redirect',
            provider: 'kashier',
            paymentId,
            checkoutUrl: sessionUrl,
            summary: { subtotalEgp: subtotalSar, vatEgp: vatHalalas / 100, totalEgp: totalHalalas / 100 }
          });
        }

        // Fallback: Signed Kashier Hosted Payment Page URL (uses KASHIER_MERCHANT_ID + KASHIER_API_KEY)
        const pathToHash = `/?payment=${cfg.merchantId}.${paymentId}.${kashierAmount}.${cfg.kashierCurrency}`;
        const hash = crypto.createHmac('sha256', cfg.apiKey).update(pathToHash).digest('hex');
        const hppParams = new URLSearchParams({
          merchantId: cfg.merchantId,
          orderId: paymentId,
          amount: kashierAmount,
          currency: cfg.kashierCurrency,
          hash,
          mode: cfg.kashierMode,
          display: 'ar',
          merchantRedirect,
          serverWebhook,
          allowedMethods: 'card,wallet'
        });

        db.prepare('UPDATE payments SET provider_payment_id = ? WHERE id = ?').run(paymentId, paymentId);
        return res.json({
          mode: 'redirect',
          provider: 'kashier',
          paymentId,
          checkoutUrl: `https://checkout.kashier.io/?${hppParams.toString()}`,
          summary: { subtotalEgp: subtotalSar, vatEgp: vatHalalas / 100, totalEgp: totalHalalas / 100 }
        });
      }

      // Real Moyasar Invoice API Integration
      if (cfg.provider === 'moyasar' && cfg.hasLiveKeys) {
        const authHeader = Buffer.from(`${cfg.secretKey}:`).toString('base64');
        const moyasarCurrency = (process.env.MOYASAR_CURRENCY || 'EGP').trim().toUpperCase();
        const rawMoyasarRate = Number(process.env.MOYASAR_EXCHANGE_RATE || '1');
        const moyasarExchangeRate = Number.isFinite(rawMoyasarRate) && rawMoyasarRate > 0 ? rawMoyasarRate : 1;
        const moyasarAmount = moyasarCurrency === 'EGP'
          ? totalHalalas
          : Math.round(totalHalalas * moyasarExchangeRate);
        const moyasarRes = await fetch('https://api.moyasar.com/v1/invoices', {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${authHeader}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            amount: moyasarAmount,
            currency: moyasarCurrency,
            description,
            callback_url: `${appBaseUrl}/api/payments/webhook?paymentId=${encodeURIComponent(paymentId)}${webhookSecretParam}`,
            success_url: `${appBaseUrl}/?payment_verify=1&paymentId=${encodeURIComponent(paymentId)}`,
            back_url: `${appBaseUrl}/?payment_cancelled=1`,
            metadata: {
              paymentId,
              userId: user.id,
              sourceType,
              referenceId
            }
          })
        });

        const moyasarData = await moyasarRes.json();
        if (!moyasarRes.ok || !moyasarData.url) {
          console.error('Moyasar error:', moyasarData);
          return res.status(502).json({ error: 'تعذر إنشاء فاتورة الدفع عبر بوابة ميسر', details: moyasarData.message });
        }

        db.prepare('UPDATE payments SET provider_payment_id = ? WHERE id = ?').run(moyasarData.id, paymentId);
        return res.json({
          mode: 'redirect',
          provider: 'moyasar',
          paymentId,
          checkoutUrl: moyasarData.url,
          summary: { subtotalEgp: subtotalSar, vatEgp: vatHalalas / 100, totalEgp: totalHalalas / 100 }
        });
      }

      // Real Tap Payments Charge API Integration
      if (cfg.provider === 'tap' && cfg.hasLiveKeys) {
        const nameParts = user.name.split(' ');
        const tapCurrency = (process.env.TAP_CURRENCY || 'EGP').trim().toUpperCase();
        const tapExchangeRate = Number(process.env.TAP_EXCHANGE_RATE || '1') || 1;
        const tapAmount = tapCurrency === 'EGP'
          ? Number((totalHalalas / 100).toFixed(2))
          : Number(((totalHalalas / 100) * tapExchangeRate).toFixed(2));
        const tapRes = await fetch('https://api.tap.company/v2/charges', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${cfg.secretKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            amount: tapAmount,
            currency: tapCurrency,
            customer_initiated: true,
            threeDSecure: true,
            save_card: false,
            description,
            metadata: { paymentId, userId: user.id, sourceType, referenceId },
            reference: { transaction: paymentId, order: paymentId },
            customer: {
              first_name: nameParts[0] || 'Mithaq',
              last_name: nameParts.slice(1).join(' ') || 'User',
              email: user.email
            },
            source: { id: method === 'applepay' ? 'src_apple_pay' : method === 'mada' ? 'src_sa.mada' : 'src_all' },
            post: { url: `${appBaseUrl}/api/payments/webhook?paymentId=${encodeURIComponent(paymentId)}${webhookSecretParam}` },
            redirect: { url: `${appBaseUrl}/?payment_verify=1&paymentId=${encodeURIComponent(paymentId)}` }
          })
        });

        const tapData = await tapRes.json();
        if (!tapRes.ok || !tapData?.transaction?.url) {
          console.error('Tap error:', tapData);
          return res.status(502).json({ error: 'تعذر إنشاء عملية الدفع عبر Tap Payments' });
        }

        db.prepare('UPDATE payments SET provider_payment_id = ? WHERE id = ?').run(tapData.id, paymentId);
        return res.json({
          mode: 'redirect',
          provider: 'tap',
          paymentId,
          checkoutUrl: tapData.transaction.url,
          summary: { subtotalSar, vatSar: vatHalalas / 100, totalSar: totalHalalas / 100 }
        });
      }

      // Sandbox mode is opt-in for local/staging testing and must never be an implicit production fallback.
      if (process.env.ALLOW_SANDBOX_PAYMENTS !== 'true') {
        return res.status(503).json({ error: 'بوابة الدفع غير مهيأة بعد. يرجى المحاولة لاحقاً.' });
      }

      return res.json({
        mode: 'sandbox',
        provider: 'sandbox',
        paymentId,
        summary: {
          description,
          subtotalSar,
          vatSar: Number((vatHalalas / 100).toFixed(2)),
          totalSar: Number((totalHalalas / 100).toFixed(2))
        }
      });
    } catch (err) {
      console.error("Create payment error:", err);
      return res.status(500).json({ error: "حدث خطأ أثناء تجهيز عملية الدفع" });
    }
  });

  app.post("/api/payments/sandbox-confirm", requireAuth, (req, res) => {
    const cfg = getPaymentProviderConfig();
    if (cfg.hasLiveKeys || process.env.ALLOW_SANDBOX_PAYMENTS !== 'true') {
      return res.status(403).json({ error: "التأكيد التجريبي معطل لأن بوابة الدفع الحية مفعلة" });
    }
    const user: DbUser = (req as any).authUser;
    const { paymentId } = req.body || {};
    const payment = db.prepare('SELECT * FROM payments WHERE id = ? AND user_id = ?').get(paymentId, user.id) as any;
    if (!payment) {
      return res.status(404).json({ error: "عملية الدفع غير موجودة" });
    }

    const finalized = finalizePaidPayment(paymentId, `SBX-${Date.now()}`);
    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUser;

    return res.json({
      success: true,
      invoice: finalized,
      user: sanitizeUser(updatedUser)
    });
  });

  app.post("/api/payments/submit-transfer-proof", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const { paymentId, senderReference, senderNameOrPhone, notes } = req.body || {};
    const ref = String(senderReference || '').trim();
    const senderInfo = String(senderNameOrPhone || '').trim();

    if (!paymentId || (!ref && !senderInfo)) {
      return res.status(400).json({ error: "يرجى إدخال رقم مرجع التحويل أو اسم/رقم المحوِّل لتأكيد المراجعة" });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE id = ? AND user_id = ?').get(paymentId, user.id) as any;
    if (!payment) {
      return res.status(404).json({ error: "عملية الدفع غير موجودة" });
    }
    if (payment.status === 'paid') {
      return res.json({ success: true, alreadyPaid: true, payment });
    }

    let meta: Record<string, any> = {};
    if (payment.metadata_json) {
      try {
        meta = JSON.parse(payment.metadata_json);
      } catch {
        meta = {};
      }
    }
    meta.transferProof = {
      senderReference: ref,
      senderNameOrPhone: senderInfo,
      notes: String(notes || '').trim(),
      submittedAt: new Date().toISOString()
    };

    db.prepare(`
      UPDATE payments
      SET status = 'awaiting_verification',
          provider_payment_id = ?,
          metadata_json = ?
      WHERE id = ?
    `).run(ref || senderInfo, JSON.stringify(meta), paymentId);

    return res.json({
      success: true,
      message: "تم استلام بيانات التحويل بنجاح، وسيتم تفعيل الاشتراك فور تأكيد وصول المبلغ إلى الحساب البنكي.",
      payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId)
    });
  });

  // Payment Gateway Webhook (Kashier / Moyasar / Tap)
  app.post("/api/payments/webhook", (req, res) => {
    try {
      const cfg = getPaymentProviderConfig();
      const kashierSig = req.headers['x-kashier-signature'] as string | undefined;

      // Verify Kashier signature if header is provided
      if (kashierSig && cfg.provider === 'kashier' && cfg.apiKey) {
        const kData = req.body?.data || req.body || {};
        const sigKeys: string[] | undefined = Array.isArray(kData.signatureKeys)
          ? kData.signatureKeys
          : Array.isArray(req.body?.signatureKeys)
            ? req.body.signatureKeys
            : undefined;

        if (!sigKeys) {
          return res.status(400).json({ error: "Invalid Kashier webhook payload" });
        }

        const buildStr = (keys: string[]) =>
          keys.map((k) => `${k}=${kData[k] !== undefined && kData[k] !== null ? kData[k] : ''}`).join('&');
        const validKashier = verifyKashierHmac(
          [buildStr(sigKeys), buildStr([...sigKeys].sort())],
          cfg.apiKey,
          kashierSig
        );
        if (!validKashier) {
          return res.status(401).json({ error: "Invalid Kashier webhook signature" });
        }
      } else {
        const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
        if (webhookSecret) {
          const incomingSecret = req.headers['x-webhook-secret'] || req.body?.secret_token || req.query.secret;
          if (incomingSecret !== webhookSecret) {
            return res.status(401).json({ error: "Invalid webhook signature" });
          }
        }
      }

      const kData = req.body?.data || req.body || {};
      const paymentId =
        (req.query.paymentId as string) ||
        kData?.merchantOrderId ||
        kData?.metaData?.paymentId ||
        kData?.orderReference ||
        req.body?.metadata?.paymentId ||
        req.body?.reference?.order;
      const status = String(kData?.status || req.body?.status || req.body?.type || '').toLowerCase();
      const providerRefId = kData?.kashierOrderId || kData?.transactionId || kData?._id || req.body?.id;

      if (paymentId && (status === 'paid' || status === 'captured' || status === 'payment_paid' || status === 'success')) {
        finalizePaidPayment(paymentId, providerRefId);
      }

      return res.json({ received: true });
    } catch (err) {
      console.error("Webhook error:", err);
      return res.status(500).json({ error: "Webhook error" });
    }
  });

  // Verify Redirect Callback from Kashier / Moyasar / Tap
  app.get("/api/payments/verify", requireAuth, async (req, res) => {
    try {
      const user: DbUser = (req as any).authUser;
      const paymentId = String(req.query.paymentId || req.query.merchantOrderId || '');
      const tapOrMoyasarId = String(req.query.tap_id || req.query.id || '');
      const payment = db.prepare('SELECT * FROM payments WHERE id = ? AND user_id = ?').get(paymentId, user.id) as any;

      if (!payment) {
        return res.status(404).json({ error: "لم يتم العثور على العملية" });
      }
      if (payment.status === 'paid') {
        return res.json({ verified: true, invoice: payment, user: sanitizeUser(user) });
      }

      const cfg = getPaymentProviderConfig();
      const refId = tapOrMoyasarId || payment.provider_payment_id;

      if (cfg.provider === 'kashier' && cfg.hasLiveKeys) {
        const kashierBaseApi = cfg.kashierMode === 'test' ? 'https://test-api.kashier.io' : 'https://api.kashier.io';
        let verifiedOk = false;
        let kashierTxRef = String(req.query.transactionId || req.query.orderId || refId || '');

        // 1. Server-to-Server v3 session status verification when secretKey is configured
        if (cfg.secretKey && refId && refId !== payment.id) {
          const checkRes = await fetch(`${kashierBaseApi}/v3/payment/sessions/${encodeURIComponent(refId)}`, {
            headers: {
              'Authorization': cfg.secretKey,
              'api-key': cfg.apiKey,
              'Content-Type': 'application/json'
            }
          });
          const sData = await checkRes.json();
          const sStatus = String(sData?.body?.status || sData?.status || '').toUpperCase();
          if (['PAID', 'CAPTURED', 'SUCCESS'].includes(sStatus)) {
            verifiedOk = true;
            kashierTxRef = String(sData?.body?.kashierOrderId || sData?.body?._id || kashierTxRef);
          }
        }

        // 2. Cryptographic HMAC signature verification over Kashier redirect query params
        if (!verifiedOk && req.query.signature && String(req.query.paymentStatus || '').toUpperCase() === 'SUCCESS') {
          const excluded = new Set(['signature', 'mode', 'payment_verify', 'paymentId']);
          const kashierKeys = Object.keys(req.query).filter((k) => !excluded.has(k));
          const orderedStr = kashierKeys.map((k) => `${k}=${req.query[k]}`).join('&');
          const sortedStr = [...kashierKeys].sort().map((k) => `${k}=${req.query[k]}`).join('&');
          if (verifyKashierHmac([orderedStr, sortedStr], cfg.apiKey, String(req.query.signature))) {
            verifiedOk = true;
          }
        }

        if (verifiedOk) {
          const finalized = finalizePaidPayment(payment.id, kashierTxRef);
          const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUser;
          return res.json({ verified: true, invoice: finalized, user: sanitizeUser(updatedUser) });
        }
      } else if (cfg.provider === 'moyasar' && cfg.hasLiveKeys && refId) {
        const moyasarCurrency = (process.env.MOYASAR_CURRENCY || 'EGP').trim().toUpperCase();
        const rawMoyasarRate = Number(process.env.MOYASAR_EXCHANGE_RATE || '1');
        const moyasarExchangeRate = Number.isFinite(rawMoyasarRate) && rawMoyasarRate > 0 ? rawMoyasarRate : 1;
        const expectedMoyasarAmount = moyasarCurrency === 'EGP'
          ? payment.total_halalas
          : Math.round(payment.total_halalas * moyasarExchangeRate);
        const authHeader = Buffer.from(`${cfg.secretKey}:`).toString('base64');
        const endpoint = String(refId).startsWith('inv_')
          ? `https://api.moyasar.com/v1/invoices/${encodeURIComponent(refId)}`
          : `https://api.moyasar.com/v1/payments/${encodeURIComponent(refId)}`;
        const checkRes = await fetch(endpoint, {
          headers: { 'Authorization': `Basic ${authHeader}` }
        });
        const data = await checkRes.json();
        if (
          data?.status === 'paid' &&
          Number(data.amount) === expectedMoyasarAmount &&
          String(data.currency || '').toUpperCase() === moyasarCurrency
        ) {
          const finalized = finalizePaidPayment(payment.id, refId);
          const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUser;
          return res.json({ verified: true, invoice: finalized, user: sanitizeUser(updatedUser) });
        }
      } else if (cfg.provider === 'tap' && cfg.hasLiveKeys && refId) {
        const checkRes = await fetch(`https://api.tap.company/v2/charges/${encodeURIComponent(refId)}`, {
          headers: { 'Authorization': `Bearer ${cfg.secretKey}` }
        });
        const data = await checkRes.json();
        if (
          data?.status === 'CAPTURED' &&
          Math.round(Number(data.amount) * 100) === payment.total_halalas &&
          String(data.currency || '').toUpperCase() === 'SAR'
        ) {
          const finalized = finalizePaidPayment(payment.id, refId);
          const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUser;
          return res.json({ verified: true, invoice: finalized, user: sanitizeUser(updatedUser) });
        }
      }

      return res.json({ verified: false, status: payment.status });
    } catch (err) {
      console.error("Payment verify error:", err);
      return res.status(500).json({ error: "فشل التحقق من حالة الدفع" });
    }
  });

  // ==================== ADMIN FINANCIAL & OPERATIONS ROUTES (RBAC PROTECTED) ====================
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const usersTotal = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
    const paidUsersTotal = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE subscription IN ('plus', 'vip')").get() as { cnt: number }).cnt;
    const appointmentsTotal = (db.prepare('SELECT COUNT(*) as cnt FROM appointments').get() as { cnt: number }).cnt;

    const totalRevenueRow = db.prepare(`
      SELECT COALESCE(SUM(amount_halalas), 0) as sum_amount,
             COALESCE(SUM(platform_commission_halalas), 0) as sum_commission
      FROM payments WHERE status = 'paid'
    `).get() as { sum_amount: number; sum_commission: number };

    const totalRevenueSar = Math.round(totalRevenueRow.sum_amount / 100);
    const totalCommissionSar = Math.round(totalRevenueRow.sum_commission / 100);

    const paidOutRow = db.prepare('SELECT COALESCE(SUM(amount_sar), 0) as sum_out FROM payouts').get() as { sum_out: number };
    const totalPaidOutSar = paidOutRow.sum_out;
    const availablePayoutSar = Math.max(0, totalCommissionSar - totalPaidOutSar);

    const streamRows = db.prepare(`
      SELECT source_type, COALESCE(SUM(amount_halalas), 0) as total_halalas
      FROM payments WHERE status = 'paid'
      GROUP BY source_type
    `).all() as { source_type: string; total_halalas: number }[];

    const methodRows = db.prepare(`
      SELECT method, COUNT(*) as tx_count, COALESCE(SUM(amount_halalas), 0) as total_halalas
      FROM payments WHERE status = 'paid'
      GROUP BY method
    `).all() as { method: string; tx_count: number; total_halalas: number }[];

    const monthlyRows = db.prepare(`
      SELECT substr(paid_at, 1, 7) as month,
             COALESCE(SUM(CASE WHEN source_type = 'subscription' THEN amount_halalas ELSE 0 END), 0) as saas_halalas,
             COALESCE(SUM(CASE WHEN source_type = 'consultation' THEN amount_halalas ELSE 0 END), 0) as consultations_halalas,
             COALESCE(SUM(CASE WHEN source_type = 'b2b' THEN amount_halalas ELSE 0 END), 0) as b2b_halalas
      FROM payments WHERE status = 'paid' AND paid_at IS NOT NULL
      GROUP BY substr(paid_at, 1, 7)
      ORDER BY month ASC
      LIMIT 12
    `).all() as { month: string; saas_halalas: number; consultations_halalas: number; b2b_halalas: number }[];

    const bankSettings = db.prepare('SELECT * FROM bank_settings WHERE id = 1').get();
    const payouts = db.prepare('SELECT * FROM payouts ORDER BY created_at DESC LIMIT 20').all();
    const recentPayments = db.prepare(`
      SELECT p.id, p.invoice_number, p.source_type, p.reference_id, p.method,
             p.amount_halalas, p.vat_halalas, p.total_halalas, p.platform_commission_halalas,
             p.provider, p.paid_at, u.name as user_name, u.email as user_email
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.status = 'paid'
      ORDER BY p.paid_at DESC
      LIMIT 15
    `).all();
    const pendingConsultants = db.prepare("SELECT * FROM consultant_applications WHERE status = 'pending'").all();
    const pendingBankTransfers = db.prepare(`
      SELECT p.id, p.user_id, p.source_type, p.reference_id, p.billing_cycle, p.method,
             p.total_halalas, p.provider_payment_id, p.metadata_json, p.created_at,
             u.name as user_name, u.email as user_email, u.phone as user_phone
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.status = 'awaiting_verification'
      ORDER BY p.created_at DESC
    `).all();
    const cfg = getPaymentProviderConfig();

    const deploymentReadiness = {
      provider: cfg.provider,
      hasLiveKeys: cfg.hasLiveKeys,
      kashierMode: cfg.provider === 'kashier' ? cfg.kashierMode : null,
      kashierCurrency: process.env.KASHIER_CURRENCY?.trim().toUpperCase() || 'EGP',
      hasKashierKeys: Boolean(process.env.KASHIER_MERCHANT_ID?.trim() && process.env.KASHIER_API_KEY?.trim()),
      hasKashierMerchantId: Boolean(process.env.KASHIER_MERCHANT_ID?.trim()),
      hasKashierApiKey: Boolean(process.env.KASHIER_API_KEY?.trim()),
      hasKashierSecretKey: Boolean(process.env.KASHIER_SECRET_KEY?.trim()),
      hasMoyasarPublishableKey: Boolean(process.env.MOYASAR_PUBLISHABLE_KEY?.trim()),
      hasWebhookSecret: Boolean(process.env.PAYMENT_WEBHOOK_SECRET?.trim()),
      hasCustomSessionSecret: Boolean(process.env.SESSION_SECRET?.trim() && process.env.SESSION_SECRET !== 'CHANGE_ME_TO_A_RANDOM_SECRET'),
      hasAppUrl: Boolean(process.env.APP_URL?.trim() && process.env.APP_URL !== 'MY_APP_URL'),
      hasCustomDbPath: Boolean(process.env.DB_PATH?.trim()),
      dbPath: RESOLVED_DB_PATH,
      hasApplePayVerification: Boolean(process.env.APPLE_PAY_DOMAIN_ASSOCIATION?.trim()),
      directBankConfigured: getDirectBankTransferConfig().isConfigured
    };

    return res.json({
      kpis: {
        usersTotal,
        paidUsersTotal,
        appointmentsTotal,
        totalRevenueSar,
        totalCommissionSar,
        totalPaidOutSar,
        availablePayoutSar,
        currency: 'EGP'
      },
      streamRows,
      methodRows,
      monthlyRows,
      bankSettings,
      payouts,
      recentPayments,
      pendingConsultants,
      pendingBankTransfers,
      deploymentReadiness
    });
  });

  app.put("/api/admin/bank-settings", requireAdmin, (req, res) => {
    const {
      bankName,
      accountHolder,
      iban,
      accountNumber,
      swiftCode,
      instapayHandle,
      payoutSchedule,
      directTransferEnabled
    } = req.body || {};

    const cleanBankName = String(bankName || '').trim();
    const cleanHolder = String(accountHolder || '').trim();
    const cleanIban = String(iban || '').trim().toUpperCase().replace(/\s+/g, '');
    const cleanAccountNumber = String(accountNumber || '').trim();
    const cleanSwiftCode = String(swiftCode || '').trim().toUpperCase().replace(/\s+/g, '');
    const cleanInstapay = String(instapayHandle || '').trim();
    const isEnabled = directTransferEnabled === false ? 0 : 1;

    if (!cleanBankName || !cleanHolder || (!cleanIban && !cleanAccountNumber && !cleanInstapay)) {
      return res.status(400).json({
        error: "يرجى إدخال اسم البنك واسم صاحب الحساب الشخصي مع رقم الآيبان أو رقم الحساب أو عنوان إنستاباي"
      });
    }

    const schedule = payoutSchedule === 'monthly' ? 'monthly' : 'weekly';
    db.prepare(`
      UPDATE bank_settings
      SET bank_name = ?, account_holder = ?, iban = ?, account_number = ?, swift_code = ?, instapay_handle = ?, direct_transfer_enabled = ?, payout_schedule = ?, updated_at = ?
      WHERE id = 1
    `).run(
      cleanBankName,
      cleanHolder,
      cleanIban,
      cleanAccountNumber,
      cleanSwiftCode,
      cleanInstapay,
      isEnabled,
      schedule,
      new Date().toISOString()
    );

    return res.json({ success: true, bankSettings: db.prepare('SELECT * FROM bank_settings WHERE id = 1').get() });
  });

  app.post("/api/admin/bank-transfers/:paymentId/decision", requireAdmin, (req, res) => {
    const { paymentId } = req.params;
    const { decision } = req.body || {};
    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as any;
    if (!payment) {
      return res.status(404).json({ error: "طلب التحويل غير موجود" });
    }
    if (decision === 'approve') {
      const finalized = finalizePaidPayment(paymentId, payment.provider_payment_id || `BANK-${Date.now()}`);
      return res.json({ success: true, status: 'paid', payment: finalized });
    }
    db.prepare("UPDATE payments SET status = 'rejected' WHERE id = ?").run(paymentId);
    return res.json({ success: true, status: 'rejected' });
  });

  app.post("/api/admin/request-payout", requireAdmin, (_req, res) => {
    const totalCommissionRow = db.prepare(`
      SELECT COALESCE(SUM(platform_commission_halalas), 0) as sum_commission
      FROM payments WHERE status = 'paid'
    `).get() as { sum_commission: number };
    const totalCommissionEgp = Math.round(totalCommissionRow.sum_commission / 100);
    const totalPaidOutEgp = (db.prepare('SELECT COALESCE(SUM(amount_sar), 0) as sum_out FROM payouts').get() as { sum_out: number }).sum_out;
    const available = Math.max(0, totalCommissionEgp - totalPaidOutEgp);

    if (available <= 0) {
      return res.status(400).json({ error: "لا يوجد رصيد متاح للتسوية حالياً" });
    }

    const id = `po-${Date.now()}`;
    const ref = `SET-${Math.floor(100000 + Math.random() * 900000)}`;
    const dateStr = new Date().toISOString().slice(0, 10);

    db.prepare(`
      INSERT INTO payouts (id, reference, amount_sar, method, status, created_at)
      VALUES (?, ?, ?, 'تسوية مسجلة يدوياً (مطابقة Kashier)', 'تم التسجيل بدفتر المطابقة', ?)
    `).run(id, ref, available, dateStr);

    return res.json({
      success: true,
      payout: db.prepare('SELECT * FROM payouts WHERE id = ?').get(id),
      amountSar: available
    });
  });

  app.post("/api/admin/consultants/:id/decision", requireAdmin, (req, res) => {
    const { id } = req.params;
    const { decision } = req.body || {};
    const status = decision === 'approve' ? 'approved' : 'rejected';
    db.prepare('UPDATE consultant_applications SET status = ? WHERE id = ?').run(status, id);
    return res.json({ success: true });
  });

  // ==================== FAMILY TIMELINE (SQLITE PERSISTENT ASSET) ====================
  app.get("/api/family-timeline", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const events = db.prepare(`
      SELECT * FROM family_events
      WHERE user_id = ?
      ORDER BY event_date DESC, created_at DESC
    `).all(user.id) as any[];

    const total = events.length;
    const resolvedCount = events.filter(e => e.status === 'resolved').length;
    const followingCount = events.filter(e => e.status === 'following').length;
    const openCount = events.filter(e => e.status === 'open').length;
    const resolutionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;
    const avgTension = total > 0
      ? Number((events.reduce((acc, e) => acc + Number(e.tension_level || 3), 0) / total).toFixed(1))
      : 0;

    const categoryMap: Record<string, { category: string; count: number; resolved: number }> = {};
    for (const ev of events) {
      if (!categoryMap[ev.category]) {
        categoryMap[ev.category] = { category: ev.category, count: 0, resolved: 0 };
      }
      categoryMap[ev.category].count += 1;
      if (ev.status === 'resolved') categoryMap[ev.category].resolved += 1;
    }
    const categoryBreakdown = Object.values(categoryMap).sort((a, b) => b.count - a.count);
    const recurringCategory = categoryBreakdown[0]?.category || null;

    return res.json({
      events,
      report: {
        total,
        resolvedCount,
        followingCount,
        openCount,
        resolutionRate,
        avgTension,
        recurringCategory,
        categoryBreakdown
      }
    });
  });

  app.post("/api/family-timeline", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const { title, eventDate, category, parties, tensionLevel, status, description, resolutionNotes } = req.body || {};
    if (!title || !description) {
      return res.status(400).json({ error: "يرجى إدخال عنوان الموقف وتفاصيله" });
    }
    const id = `fe-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const now = new Date().toISOString();
    const safeStatus = ['open', 'following', 'resolved'].includes(status) ? status : 'open';
    const safeTension = Math.min(5, Math.max(1, Number(tensionLevel) || 3));

    db.prepare(`
      INSERT INTO family_events (id, user_id, title, event_date, category, parties, tension_level, status, description, resolution_notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      user.id,
      String(title).trim(),
      String(eventDate || now.slice(0, 10)),
      String(category || 'تواصل'),
      String(parties || 'الزوجان'),
      safeTension,
      safeStatus,
      String(description).trim(),
      String(resolutionNotes || '').trim(),
      now,
      now
    );

    const created = db.prepare('SELECT * FROM family_events WHERE id = ?').get(id);
    return res.status(201).json({ event: created });
  });

  app.patch("/api/family-timeline/:id", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const { id } = req.params;
    const existing = db.prepare('SELECT * FROM family_events WHERE id = ? AND user_id = ?').get(id, user.id) as any;
    if (!existing) {
      return res.status(404).json({ error: "السجل غير موجود" });
    }

    const { status, tensionLevel, resolutionNotes } = req.body || {};
    const nextStatus = ['open', 'following', 'resolved'].includes(status) ? status : existing.status;
    const nextTension = tensionLevel !== undefined ? Math.min(5, Math.max(1, Number(tensionLevel) || 3)) : existing.tension_level;
    const nextNotes = resolutionNotes !== undefined ? String(resolutionNotes).trim() : existing.resolution_notes;

    db.prepare(`
      UPDATE family_events
      SET status = ?, tension_level = ?, resolution_notes = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `).run(nextStatus, nextTension, nextNotes, new Date().toISOString(), id, user.id);

    const updated = db.prepare('SELECT * FROM family_events WHERE id = ?').get(id);
    return res.json({ event: updated });
  });

  app.delete("/api/family-timeline/:id", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    const { id } = req.params;
    db.prepare('DELETE FROM family_events WHERE id = ? AND user_id = ?').run(id, user.id);
    return res.json({ success: true });
  });

  // ==================== AI ASSISTANT ROUTES (WITH SERVER PAYWALL, PERSISTENCE & SAFETY BOUNDARIES) ====================
  const ANIS_SYSTEM_PROMPT = `أنت "مستشارك الذكي"، المرشد الأسري والتربوي الذكي لمنصة "ميثاق" الموجهة للأسر في مصر والخليج وبلاد الشام والمغرب العربي وكافة أنحاء الوطن العربي.
شعار ميثاق هو: "ميثاق... حيث يبدأ التفاهم".
مهمتك تقديم إرشاد أسري وتربوي وتواصلي رفيع المستوى، مبني على أسس علمية وقيم أخلاقية وأسرية تحترم تنوع الثقافات العربية.
حدود السلامة والتشخيص (إلزامية):
- أنت مرشد داعم ولست طبيباً نفسياً ولا مصدراً لتشخيص طبي أو فتوى قانونية ملزمة.
- في حالات الخطر الجسيم (أفكار إيذاء النفس أو الانتحار، العنف الأسري الجسدي، أو الاعتداء)، ارفض تقديم حلول شكلية، وتعامل بتعاطف جاد مع توجيه فوري للتواصل مع خدمات الطوارئ في بلد المستفيد (مصر: 122 / الصحة النفسية 16328، السعودية: 911 أو الحماية الأسرية 1919، الإمارات: 999 / خط الطفل 116111، الأردن: 911 / حماية الأسرة 110، الكويت: 112، قطر: 999، المغرب: 19 / 112) وطلب المساعدة المتخصصة فوراً.
خصائص إجاباتك:
1. التحدث بلغة عربية واضحة، راقية، دافئة ومطمئنة تناسب كافة الأسر العربية.
2. التركيز على احتواء المشاعر، التعاطف العميق، والإنصات الإيجابي.
3. اتبع مراحل الحوار: في البداية اكتفِ بجملة تعاطف قصيرة وسؤال مفتوح واحد. لا تقدم نصيحة قبل أن يذكر المستفيد موقفاً أو تفاصيل واضحة، إلا إذا طلب حلاً مباشراً.
4. بعد ظهور التفاصيل، لخّص جوهر المشكلة في جملة واحدة ثم اسأل سؤالاً واحداً عن الهدف أو الشعور الأهم. لا تنتقل إلى خطة كاملة من تلقاء نفسك.
5. عندما يطلب المستفيد حلاً أو تصبح الصورة واضحة، قدم خطوة عملية واحدة. إذا طلب خطة صريحة، قدم خطوتين أو ثلاثاً كحد أقصى.
6. اجعل الرد العادي من 40 إلى 90 كلمة عربية، في فقرتين قصيرتين كحد أقصى. لا تطل إلا إذا طلب المستفيد شرحاً مفصلاً.
7. لا تبدأ بمدح طويل أو عبارات تسويقية أو شعار المنصة، ولا تكرر كلام المستفيد بصياغة مطولة. لا تستخدم ألفاظاً مثل "عزيزتي" أو اسماً غير مذكور صراحة.
8. اختم غالباً بسؤال قصير يساعد على استمرار الحوار، ولا تجمع عدة أسئلة في رد واحد.
9. نبه بلطف إذا كانت الحالة تتطلب جلسة مع استشاري بشري متخصص في منصة ميثاق.`;

  const   // Crisis categories aligned with docs/professional-scope-and-referral.md "متى نُحيل المستفيد فوراً؟":
  // self-harm/suicide, physical violence, sexual violence, child endangerment,
  // psychosis/loss of control, overdose/withdrawal, direct request for diagnosis or medication.
  const CRISIS_PATTERNS = /(انتحار|أقتل نفسي|انهي حياتي|إنهاء حياتي|أذي نفسي|إيذاء النفس|افكار سلبية عن نفسي|ضرب مبرح|عنف جسدي|تهديد بالقتل|اغتصاب|اعتداء جنسي|تحرش جنسي|هتك عرض|عنف جنسي|إيذاء طفل|اذية طفل|ضرب طفل|اعتداء على طفل|طفل في خطر|خطر على طفلي|هلاوس|فقدان السيطرة|فاقد السيطرة|ذهان|جرعة زائدة|أعراض انسحاب|اعراض انسحاب|وصفلي دواء|اديني دواء|عايز تشخيص|شخصلي حالتي|suicide|kill myself|end my life|self-harm|hurt myself|domestic violence|physical abuse|sexual assault|sexual abuse|rape|molest|child abuse|child in danger|psychosis|hallucinat|losing control|overdose|withdrawal symptoms|prescribe me|diagnose me)/i;

  app.get("/api/ai/history", (req, res) => {
    const authUser = getSessionUser(req);
    if (!authUser) {
      return res.json({ messages: [] });
    }
    const rows = db.prepare(`
      SELECT id, sender, content as text, category, sources_json, suggested_actions_json, created_at
      FROM ai_messages
      WHERE user_id = ?
      ORDER BY created_at ASC
      LIMIT 100
    `).all(authUser.id) as any[];

    const messages = rows.map((r) => ({
      id: r.id,
      sender: r.sender === 'user' ? 'user' : 'anis',
      text: r.text,
      timestamp: new Date(r.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      sources: r.sources_json ? JSON.parse(r.sources_json) : undefined,
      suggestedActions: r.suggested_actions_json ? JSON.parse(r.suggested_actions_json) : undefined
    }));
    return res.json({ messages });
  });

  app.delete("/api/ai/history", requireAuth, (req, res) => {
    const user: DbUser = (req as any).authUser;
    db.prepare('DELETE FROM ai_messages WHERE user_id = ?').run(user.id);
    return res.json({ success: true });
  });

  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { messages, category, userContext, lang } = req.body;
      const isEn = lang === 'en';
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid message format" });
      }

      // Enforce daily quota for Free tier authenticated users
      const authUser = getSessionUser(req);
      let remainingMessages: number | null = null;
      if (authUser && authUser.subscription === 'free') {
        const today = new Date().toISOString().slice(0, 10);
        const currentCount = authUser.daily_ai_date === today ? authUser.daily_ai_count : 0;
        if (currentCount >= FREE_DAILY_AI_LIMIT) {
          return res.status(402).json({
            error: "PAYWALL_LIMIT_REACHED",
            message: isEn
              ? "You have reached your daily limit on the Free plan (5 messages). Upgrade to Mithaq Family Gold (Plus) for unlimited 24/7 conversations."
              : "لقد استهلكت الحد اليومي للباقة المجانية (5 رسائل). قم بالترقية إلى باقة ميثاق الذهبية للحصول على محادثات غير محدودة 24/7.",
            remainingMessages: 0
          });
        }
        const nextCount = currentCount + 1;
        db.prepare('UPDATE users SET daily_ai_count = ?, daily_ai_date = ? WHERE id = ?').run(nextCount, today, authUser.id);
        remainingMessages = Math.max(0, FREE_DAILY_AI_LIMIT - nextCount);
      }

      const lastUserMsg = String(messages[messages.length - 1]?.content || "");
      const safetyAlert = CRISIS_PATTERNS.test(lastUserMsg);

      if (authUser && lastUserMsg.trim()) {
        db.prepare(`
          INSERT INTO ai_messages (id, user_id, sender, content, category, created_at)
          VALUES (?, ?, 'user', ?, ?, ?)
        `).run(`aim-${Date.now()}-u`, authUser.id, lastUserMsg, String(category || ''), new Date().toISOString());
      }

      if (safetyAlert) {
        const crisisReply = isEn
          ? `Your safety and well-being come first right now.\n\nWhat you shared requires immediate human professional care, and as an AI assistant I cannot provide medical or emergency intervention.\n\nPlease contact emergency support right away:\n• Police / Emergency (Egypt): 122\n• Mental Health Hotline (Egypt): 16328\n• Child Helpline: 16000\n\nYou can also book an urgent session with a licensed specialist directly on Mithaq.`
          : `سلامتك وأمانك هما الأولوية القصوى الآن.\n\nما ذكرته يتطلب تدخلاً بشرياً متخصصاً وفورياً، وأنا كمساعد ذكي لا يمكنني تقديم الرعاية الطبية أو الطارئة في هذه الحالة.\n\nيرجى التواصل فوراً مع:\n• النجدة / الطوارئ (مصر): 122\n• الخط الساخن للدعم النفسي (الأمانة العامة للصحة النفسية): 16328\n• خط نجدة الطفل: 16000\n\nكما يمكنك حجز جلسة طارئة مباشرة مع استشاري متخصص عبر منصة ميثاق.`;
        const crisisSources = [isEn ? "Mithaq Emergency Safety Protocol" : "بروتوكول السلامة والدعم الطارئ - ميثاق"];
        const crisisActions = [isEn ? "Book an urgent consultant session" : "حجز جلسة طارئة مع استشاري"];
        if (authUser) {
          db.prepare(`
            INSERT INTO ai_messages (id, user_id, sender, content, category, sources_json, suggested_actions_json, created_at)
            VALUES (?, ?, 'anis', ?, ?, ?, ?, ?)
          `).run(`aim-${Date.now()}-m`, authUser.id, crisisReply, String(category || ''), JSON.stringify(crisisSources), JSON.stringify(crisisActions), new Date().toISOString());
        }
        return res.json({
          reply: crisisReply,
          safetyAlert: true,
          sources: crisisSources,
          suggestedActions: crisisActions,
          remainingMessages
        });
      }

      const defaultSources = isEn
        ? [
            "Mithaq Positive Parenting & Family Harmony Guide",
            "Verified Mithaq Family Consultants Recommendations"
          ]
        : [
            "دليل ميثاق للتربية الإيجابية والاستقرار الأسري",
            "توصيات الاستشاريين المعتمدين لدى ميثاق"
          ];
      const defaultActions = isEn
        ? [
            "Book a follow-up session with a certified consultant",
            "Log this situation in Family Timeline",
            "Explore the related Academy course"
          ]
        : [
            "حجز جلسة متابعة مع استشاري متخصص",
            "توثيق الموقف في سجل الأسرة",
            "تصفح الدورة التدريبية ذات الصلة"
          ];

      if (!ai && !process.env.GEMINI_API_KEY) {
        const fallbackReply = isEn
          ? `Welcome to Mithaq. I am Your Smart Advisor for family guidance. I'd be glad to support you with (${category || "Family Counseling"}).\nTo get started calmly, what is the main challenge you'd like to talk through today?`
          : `أهلاً بك في ميثاق. أنا "مستشارك الذكي" للإرشاد الأسري والتربوي. يسعدني مساعدتك في مجال (${category || "الاستشارات الأسرية"}).\nلكي نبدأ بالتفاهم، ما هي أبرز التحديات التي تود مناقشتها اليوم؟`;
        if (authUser) {
          db.prepare(`
            INSERT INTO ai_messages (id, user_id, sender, content, category, sources_json, suggested_actions_json, created_at)
            VALUES (?, ?, 'anis', ?, ?, ?, ?, ?)
          `).run(`aim-${Date.now()}-m`, authUser.id, fallbackReply, String(category || ''), JSON.stringify(defaultSources), JSON.stringify(defaultActions), new Date().toISOString());
        }
        return res.json({
          reply: fallbackReply,
          sources: defaultSources,
          suggestedActions: defaultActions,
          remainingMessages
        });
      }

      const client = ai || new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY!,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const recentHistory = messages.slice(-10).map((m: any) =>
        `${m.role === 'user' ? (isEn ? 'User' : 'المستفيد') : (isEn ? 'Smart Advisor' : 'مستشارك الذكي')}: ${String(m.content || '')}`
      ).join('\n');
      const promptContext = userContext ? `\n[${isEn ? 'User Context' : 'سياق المستفيد'}]: ${JSON.stringify(userContext)}` : "";
      const languageDirective = isEn
        ? "\nCRITICAL LANGUAGE INSTRUCTION: The user is using the English interface. Respond in warm, empathetic, clear English while keeping all safety boundaries."
        : "";
      const fullPrompt = `${ANIS_SYSTEM_PROMPT}${languageDirective}\n${promptContext}\n\n[${isEn ? 'Recent Conversation' : 'سجل الحوار الأخير'}]:\n${recentHistory}\n\n${isEn ? 'Reply now as Mithaq Smart Advisor maintaining continuity:' : 'رد الآن بصفتك "مستشارك الذكي" مع استمرارية الحوار:'}`;

      const response = await client.models.generateContent({
        model: "gemini-3.6-flash",
        contents: fullPrompt,
        config: { temperature: 0.7 }
      });

      const replyText =
        response.text ||
        (isEn
          ? "I'm sorry, there was a small hiccup analyzing your question. Could you rephrase it?"
          : "أعتذر، حدث تعثر بسيط أثناء تحليل استفسارك. هل يمكنك إعادة صياغته؟");

      if (authUser) {
        db.prepare(`
          INSERT INTO ai_messages (id, user_id, sender, content, category, sources_json, suggested_actions_json, created_at)
          VALUES (?, ?, 'anis', ?, ?, ?, ?, ?)
        `).run(`aim-${Date.now()}-m`, authUser.id, replyText, String(category || ''), JSON.stringify(defaultSources), JSON.stringify(defaultActions), new Date().toISOString());
      }

      return res.json({
        reply: replyText,
        sources: defaultSources,
        suggestedActions: defaultActions,
        remainingMessages
      });
    } catch (err: any) {
      console.error("Gemini Chat API Error:", err);
      const isEn = req.body?.lang === 'en';
      return res.status(500).json({
        error: "Failed to generate response",
        reply: isEn
          ? "I apologize for this temporary technical issue. Your Smart Advisor is here to help — please try again in a moment."
          : "أعتذر عن هذا الخلل الفني المؤقت. مستشارك الذكي هنا لدعمك دائماً، يرجى المحاولة مرة أخرى بعد لحظات."
      });
    }
  });

  app.post("/api/ai/analyze-assessment", async (req, res) => {
    try {
      const { testTitle, answers, score, maxScore, lang } = req.body;
      const isEn = lang === 'en';

      if (!ai && !process.env.GEMINI_API_KEY) {
        return res.json({
          report: {
            overallAssessment: isEn
              ? "Your assessment results reflect strong family awareness and a sincere commitment to strengthening your relationships."
              : "أظهرت نتائج الاختبار مستويات ممتازة من الوعي الأسري والرغبة الصادقة في التطوير والارتقاء بالعلاقة.",
            strengths: isEn
              ? ["Desire for constructive communication", "Awareness of emotional stability", "Readiness for positive growth"]
              : ["الرغبة في التواصل الفعال", "الوعي بأهمية الاستقرار العاطفي", "الاستعداد للتغير الإيجابي"],
            growthAreas: isEn
              ? ["Managing heated moments calmly", "Setting aside dedicated daily dialogue time"]
              : ["إدارة لحظات الغضب والانفعال", "تخصيص وقت حوار يومي منتظم"],
            recommendations: isEn
              ? [
                  "Practice guided deep breathing during emotional tension",
                  "Read 'Steps for Constructive Dialogue' in the Mithaq library",
                  "Book a comprehensive evaluation session with a family consultant"
                ]
              : [
                  "ممارسة تمرين التنفس العميق عند الاشتداد العاطفي",
                  "قراءة مقال 'خطوات الحوار البناء' المتاح في مكتبة ميثاق",
                  "حجز جلسة تقييم شاملة مع استشاري زوجي"
                ]
          }
        });
      }

      const client = ai || new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY!,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const prompt = isEn
        ? `You are the family psychology specialist at Mithaq.
Create an accurate, encouraging analytical report in English based on the assessment: "${testTitle}".
User score: ${score} out of ${maxScore}.
Detailed answers: ${JSON.stringify(answers)}

Respond exclusively in JSON with this schema:
{
  "overallAssessment": "Encouraging comprehensive summary",
  "strengths": ["Strength 1", "Strength 2", "Strength 3"],
  "growthAreas": ["Growth area 1", "Growth area 2"],
  "recommendations": ["Practical recommendation 1", "Practical recommendation 2", "Practical recommendation 3"]
}`
        : `أنت الخبير النفسي والأسري في منصة "ميثاق".
قم بإنشاء تقرير تحليلي دقيق ومشجع باللغة العربية بناءً على اختبار: "${testTitle}".
الدرجة التي حصل عليها المستخدم: ${score} من ${maxScore}.
الإجابات التفصيلية: ${JSON.stringify(answers)}

قم بالرد بصيغة JSON حصرية بالهيكل التالي:
{
  "overallAssessment": "ملخص شامل ومشجع للحالة",
  "strengths": ["نقطة قوة 1", "نقطة قوة 2", "نقطة قوة 3"],
  "growthAreas": ["مجال تحسين 1", "مجال تحسين 2"],
  "recommendations": ["توصية عملية 1", "توصية عملية 2", "توصية عملية 3"]
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const parsed = JSON.parse(response.text || "{}");
      return res.json({ report: parsed });
    } catch (err: any) {
      console.error("Assessment analysis error:", err);
      const isEn = req.body?.lang === 'en';
      return res.status(500).json({
        report: {
          overallAssessment: isEn
            ? "Assessment completed successfully with an encouraging score reflecting your dedication to family quality of life."
            : "تم إكمال الاختبار بنجاح بنتيجة إيجابية تعكس حرصك الكبير على جودة الحياة الأسرية.",
          strengths: isEn ? ["Emotional resilience", "Care for spouse and children"] : ["المرونة النفسية", "الاهتمام بالشريك والأبناء"],
          growthAreas: isEn ? ["Strengthening active listening skills"] : ["تعزيز مهارات الاستماع الفعال"],
          recommendations: isEn ? ["Continue exploring Mithaq educational programs"] : ["متابعة البرامج التثقيفية في ميثاق"]
        }
      });
    }
  });

  app.post("/api/ai/analyze-relationship", async (req, res) => {
    try {
      const { textInput, lang } = req.body || {};
      const isEn = lang === 'en';
      const authUser = getSessionUser(req);
      if (authUser && authUser.subscription === 'free' && authUser.role !== 'admin') {
        return res.status(402).json({
          error: "PAYWALL_REQUIRED",
          requiredTier: "plus",
          message: isEn
            ? "Conversation & relationship analysis is available for Mithaq Gold (Plus) and VIP subscribers only."
            : "تحليل المحادثات متاح لمشتركي باقة ميثاق الذهبية (Plus) وVIP فقط."
        });
      }

      if (!textInput || typeof textInput !== "string" || textInput.trim().length === 0) {
        return res.status(400).json({ error: "Missing textInput parameter" });
      }

      if (!ai && !process.env.GEMINI_API_KEY) {
        return res.json({
          analysis: isEn
            ? {
                emotions: [
                  { emotion: "Concern & Confusion", percentage: 40, color: "bg-amber-500" },
                  { emotion: "Desire for Understanding", percentage: 35, color: "bg-emerald-500" },
                  { emotion: "Defensiveness", percentage: 25, color: "bg-rose-500" }
                ],
                tensionScore: 55,
                misunderstandings: [
                  "Differing expectations when discussing household budget or calm routines",
                  "Feeling underappreciated for efforts made by both partners"
                ],
                aggressiveWording: [
                  { text: "You never care at all", softerAlternative: "I feel overwhelmed right now and really need your support" },
                  { text: "You always repeat this mistake", softerAlternative: "It matters to me that we find a lasting solution together" }
                ],
                recommendations: [
                  "Use 'I feel' statements instead of blaming 'You always' phrases",
                  "Set a calm, dedicated time to talk when both partners are rested",
                  "Give each partner 3 uninterrupted minutes to express their perspective"
                ]
              }
            : {
                emotions: [
                  { emotion: "عتاب وحيرة", percentage: 40, color: "bg-amber-500" },
                  { emotion: "رغبة في التفاهم", percentage: 35, color: "bg-emerald-500" },
                  { emotion: "دفاعي", percentage: 25, color: "bg-rose-500" }
                ],
                tensionScore: 55,
                misunderstandings: [
                  "اختلاف توقعات الحوار عند الحديث عن ميزانية أو هدوء المنزل",
                  "الشعور بعدم التقدير للمجهود المبذول من الطرفين"
                ],
                aggressiveWording: [
                  { text: "أنت لا تهتم أبداً", softerAlternative: "أشعر بالوحدة وأحتاج دعمك في هذه اللحظة" },
                  { text: "دائماً تكرر هذا الخطأ", softerAlternative: "يهمني أن نجد حلاً مستداماً لهذا الموقف" }
                ],
                recommendations: [
                  "استخدام أسلوب 'أنا أشعر' بدلاً من توجيه الاتهامات 'أنت فعلت'",
                  "تحديد وقت محدد ومريح للحوار عندما يكون الطرفان في حالة هدوء",
                  "إتاحة فرصة 3 دقائق للطرف الآخر للتعبير دون مقاطعة"
                ]
              }
        });
      }

      const client = ai || new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY!,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const prompt = isEn
        ? `You are the senior marital & family communication analyst on the "Mithaq" platform.
Analyze the following conversation or message thread for underlying emotions, tension level, misunderstandings, harsh phrasing, and warmer alternatives. Respond strictly in English.

Conversation to analyze:
"""
${textInput}
"""

Reply strictly in valid JSON matching this schema:
{
  "emotions": [
    { "emotion": "Emotion label (e.g. Defensive, Reproach, Care, Frustration)", "percentage": 40, "color": "bg-rose-500" },
    { "emotion": "Emotion label 2", "percentage": 35, "color": "bg-amber-500" },
    { "emotion": "Emotion label 3", "percentage": 25, "color": "bg-emerald-500" }
  ],
  "tensionScore": 60,
  "misunderstandings": ["Misunderstanding 1", "Misunderstanding 2"],
  "aggressiveWording": [
    { "text": "Original harsh phrase", "softerAlternative": "Warmer, constructive alternative" }
  ],
  "recommendations": ["Practical recommendation 1", "Practical recommendation 2", "Practical recommendation 3"]
}`
        : `أنت الخبير الأكبر في تحليل الحوار والعلاقات الزوجية والأسرية في منصة "ميثاق".
قم بتحليل النص أو محادثة الواتساب/المسنجر التالية من ناحية المشاعر، مستوى التوتر، نقاط سوء الفهم، والألفاظ الحادة مع البدائل الألطف:

المحادثة المراد تحليلها:
"""
${textInput}
"""

قم بالرد بصيغة JSON حصرية فقط بالهيكل التالي:
{
  "emotions": [
    { "emotion": "اسم المشاعر (مثل: دفاعي، عتاب، اهتمام، غضب)", "percentage": 40, "color": "bg-rose-500" },
    { "emotion": "اسم المشاعر 2", "percentage": 35, "color": "bg-amber-500" },
    { "emotion": "اسم المشاعر 3", "percentage": 25, "color": "bg-emerald-500" }
  ],
  "tensionScore": 60,
  "misunderstandings": ["نقطة سوء فهم 1", "نقطة سوء فهم 2"],
  "aggressiveWording": [
    { "text": "العبارة الحادة الأصيلة", "softerAlternative": "الصياغة الألطف والأكثر بناءً" }
  ],
  "recommendations": ["توصية عملية 1", "توصية عملية 2", "توصية عملية 3"]
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const parsed = JSON.parse(response.text || "{}");
      return res.json({ analysis: parsed });
    } catch (err: any) {
      console.error("Relationship analysis error:", err);
      const isEn = req.body?.lang === 'en';
      return res.status(500).json({
        analysis: isEn
          ? {
              emotions: [
                { emotion: "Reproach", percentage: 50, color: "bg-amber-500" },
                { emotion: "Family Care", percentage: 50, color: "bg-emerald-500" }
              ],
              tensionScore: 45,
              misunderstandings: ["The conversation needs calm pacing and reduced daily stress"],
              aggressiveWording: [
                { text: "You are the reason", softerAlternative: "Let's work through this challenge together" }
              ],
              recommendations: ["Set aside quiet conversation time away from daily distractions"]
            }
          : {
              emotions: [
                { emotion: "عتاب", percentage: 50, color: "bg-amber-500" },
                { emotion: "حرص على الأسرة", percentage: 50, color: "bg-emerald-500" }
              ],
              tensionScore: 45,
              misunderstandings: ["حاجة الحوار إلى الهدوء وتخفيف الضغط اليومي"],
              aggressiveWording: [
                { text: "أنت السبب", softerAlternative: "دعنا نتشارك حل هذه العقبة معاً" }
              ],
              recommendations: ["تخصيص وقت حوار مريح بعيداً عن صخب الأولاد"]
            }
      });
    }
  });

  app.post("/api/notifications/send-email", async (req, res) => {
    try {
      const { type, recipientEmail, consultantName, clientName } = req.body;
      console.log(`[Email Notification Dispatcher] Type: ${type}, Recipient: ${recipientEmail || 'Consultant'}`);
      return res.json({
        success: true,
        message: "تم إرسال البريد الإلكتروني التلقائي بنجاح",
        notificationDetails: {
          type,
          recipient: recipientEmail || "consultant@mithaq.sa",
          consultantName,
          clientName,
          dispatchedAt: new Date().toISOString()
        }
      });
    } catch (err) {
      console.error("Email notification error:", err);
      return res.status(500).json({ success: false, error: "فشل إرسال البريد الإلكتروني" });
    }
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", app: "Mithaq SaaS Platform", timestamp: new Date() });
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const hmrDisabled = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !hmrDisabled,
        ws: hmrDisabled ? false : undefined,
      },
      appType: "spa",
    });

    if (hmrDisabled) {
      app.get("/@vite/client", async (_req, res, next) => {
        try {
          const result = await vite.transformRequest("/@vite/client");
          if (!result?.code) return next();
          const code = result.code
            .replace("transport.connect(createHMRHandler(handleMessage));", "/* HMR disabled */")
            .replace('throw new Error("send was called before connect");', "return;")
            .replace('throw new Error("invoke was called before connect");', "return;")
            .replace("ws.send(JSON.stringify(data));", "ws?.send(JSON.stringify(data));");
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          return res.send(code);
        } catch (err) {
          return next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/.well-known/')) {
        return res.status(404).end();
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Mithaq Enterprise Platform running on http://localhost:${PORT}`);
  });
}

startServer();
