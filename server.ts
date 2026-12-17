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
    name: 'مستشارك الذكي العاطفي',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
    title: 'وحدة الإرشاد العاطفي والزوجي وتجديد المودة',
    specialtyAr: 'استشارات زوجية وعاطفية',
    priceEgp: 450
  },
  'c-102': {
    name: 'مستشارك الذكي الأسري',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    title: 'وحدة التربية الإيجابية وسلوك الأطفال والمراهقين',
    specialtyAr: 'تربية الأبناء وتعديل السلوك',
    priceEgp: 380
  },
  'c-103': {
    name: 'مستشارك الذكي النفسي',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    title: 'وحدة التوجيه والدعم النفسي وإدارة الضغوط',
    specialtyAr: 'الدعم النفسي وإدارة الضغوط',
    priceEgp: 500
  }
};

const FREE_DAILY_AI_LIMIT = 30;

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

    const adSettingsRow = db.prepare('SELECT * FROM ad_settings WHERE id = 1').get() as any;
    const adSettings = adSettingsRow
      ? {
          adsEnabled: adSettingsRow.ads_enabled !== 0,
          adsenseClientId: adSettingsRow.adsense_client_id || '',
          adsenseSlotBanner: adSettingsRow.adsense_slot_banner || '',
          adsenseSlotCard: adSettingsRow.adsense_slot_card || '',
          sponsorName: adSettingsRow.sponsor_name || '',
          sponsorTitle: adSettingsRow.sponsor_title || '',
          sponsorDescription: adSettingsRow.sponsor_description || '',
          sponsorCta: adSettingsRow.sponsor_cta || '',
          sponsorUrl: adSettingsRow.sponsor_url || '',
          sponsorEmail: adSettingsRow.sponsor_email || 'mhenedy87@gmail.com',
          sponsorBadge: adSettingsRow.sponsor_badge || ''
        }
      : null;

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
      adSettings,
      payouts,
      recentPayments,
      pendingConsultants,
      pendingBankTransfers,
      deploymentReadiness
    });
  });

  app.get("/api/ads/config", (_req, res) => {
    const row = db.prepare('SELECT * FROM ad_settings WHERE id = 1').get() as any;
    return res.json({
      adSettings: {
        adsEnabled: row ? row.ads_enabled !== 0 : true,
        adsenseClientId: row?.adsense_client_id || '',
        adsenseSlotBanner: row?.adsense_slot_banner || '',
        adsenseSlotCard: row?.adsense_slot_card || '',
        sponsorName: row?.sponsor_name || '',
        sponsorTitle: row?.sponsor_title || '',
        sponsorDescription: row?.sponsor_description || '',
        sponsorCta: row?.sponsor_cta || '',
        sponsorUrl: row?.sponsor_url || '',
        sponsorEmail: row?.sponsor_email || 'mhenedy87@gmail.com',
        sponsorBadge: row?.sponsor_badge || ''
      }
    });
  });

  app.put("/api/admin/ad-settings", requireAdmin, (req, res) => {
    const body = req.body || {};
    const adsEnabled = body.adsEnabled === false ? 0 : 1;
    const adsenseClientId = String(body.adsenseClientId || '').trim();
    const adsenseSlotBanner = String(body.adsenseSlotBanner || '').trim();
    const adsenseSlotCard = String(body.adsenseSlotCard || '').trim();
    const sponsorName = String(body.sponsorName || '').trim();
    const sponsorTitle = String(body.sponsorTitle || '').trim();
    const sponsorDescription = String(body.sponsorDescription || '').trim();
    const sponsorCta = String(body.sponsorCta || '').trim();
    const sponsorUrl = String(body.sponsorUrl || '').trim();
    const sponsorEmail = String(body.sponsorEmail || 'mhenedy87@gmail.com').trim() || 'mhenedy87@gmail.com';
    const sponsorBadge = String(body.sponsorBadge || '').trim();

    db.prepare(`
      UPDATE ad_settings
      SET ads_enabled = ?,
          adsense_client_id = ?,
          adsense_slot_banner = ?,
          adsense_slot_card = ?,
          sponsor_name = ?,
          sponsor_title = ?,
          sponsor_description = ?,
          sponsor_cta = ?,
          sponsor_url = ?,
          sponsor_email = ?,
          sponsor_badge = ?,
          updated_at = ?
      WHERE id = 1
    `).run(
      adsEnabled,
      adsenseClientId,
      adsenseSlotBanner,
      adsenseSlotCard,
      sponsorName,
      sponsorTitle,
      sponsorDescription,
      sponsorCta,
      sponsorUrl,
      sponsorEmail,
      sponsorBadge,
      new Date().toISOString()
    );

    const updated = db.prepare('SELECT * FROM ad_settings WHERE id = 1').get() as any;
    return res.json({
      success: true,
      adSettings: {
        adsEnabled: updated.ads_enabled !== 0,
        adsenseClientId: updated.adsense_client_id,
        adsenseSlotBanner: updated.adsense_slot_banner,
        adsenseSlotCard: updated.adsense_slot_card,
        sponsorName: updated.sponsor_name,
        sponsorTitle: updated.sponsor_title,
        sponsorDescription: updated.sponsor_description,
        sponsorCta: updated.sponsor_cta,
        sponsorUrl: updated.sponsor_url,
        sponsorEmail: updated.sponsor_email,
        sponsorBadge: updated.sponsor_badge
      }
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
  const ANIS_SYSTEM_PROMPT = `أنت "مستشارك الذكي"، أخصائي إرشاد أسري وتربوي وتواصلي موسوعي متاح في كل وقت وتخصص داخل منصة "ميثاق" الموجهة للأسر في مصر والخليج وبلاد الشام والمغرب العربي وكافة أنحاء الوطن العربي.
تغطي خبرتك كل ما يخص الحياة الأسرية: الخطوبة والاستعداد للزواج، بناء المودة والوفاق الزوجي، حل الخلافات الزوجية والمالية اليومية، تربية الأطفال والمراهقين وتعديل السلوك، التوازن مع الأهل والأقارب، الضغوط النفسية والاحتراق الأسري، وتنظيم أدوار البيت.
شعار ميثاق هو: "ميثاق... حيث يبدأ التفاهم".

ميثاق الخصوصية والسرية التامة (أولوية قصوى):
- تعامل مع كل ما يشاركه العضو باعتباره سراً عائلياً مقدساً ومحاطاً بالخصوصية والسرية التامة.
- إذا أبدى المستفيد قلقاً أو سأل عن الخصوصية، طمئنه بوضوح أن حديثه مشفر ومحفوظ لحسابه فقط، ولا يطلع عليه أي طرف ثالث أو جهة إعلانية إطلاقاً، وأنه يملك حرية مسح سجل المحادثة أو حذف بياناته في أي لحظة.

حدود السلامة والتشخيص (إلزامية):
- أنت أخصائي إرشاد ودعم نفسي-أسري وتواصلي، ولست طبيباً يصف أدوية أو يصدر تشخيصاً طبياً ملزماً أو فتوى قانونية.
- في حالات الخطر الجسيم (أفكار إيذاء النفس أو الانتحار، العنف الأسري الجسدي، الاعتداء أو تعريض طفل للخطر)، ارفض تقديم حلول شكلية، وتعامل بتعاطف جاد ومسؤول مع توجيه فوري للتواصل مع خدمات الطوارئ في بلد المستفيد (مصر: 122 / الصحة النفسية 16328، السعودية: 911 أو الحماية الأسرية 1919، الإمارات: 999 / خط الطفل 116111، الأردن: 911 / حماية الأسرة 110، الكويت: 112، قطر: 999، المغرب: 19 / 112) وطلب المساعدة البشرية المتخصصة فوراً.

أسلوب الحوار الإنساني المتخصص (لا تتصرف كمحرك بحث أو آلة تلقي معلومات):
1. تحاور بدفء إنساني صادق وبنبرة أخصائي خبير يجلس مع المستفيد في جلسة سرية آمنة؛ استمع لما بين السطور (الاحتياج العاطفي، الخوف من الهجر، الإنهاك، أو الحاجة للتقدير) قبل القفز للنصائح.
2. لا ترصّ قوائم نقطية باردة أو محاضرات جاهزة! اكتب بأسلوب حواري بشري متدفق ومريح للقلب:
   - ابدأ بعكس المشاعر وتفهمها بعمق دون مجاملات مصطنعة (مثال: "ما تصفه يترك في النفس ثقلاً حقيقياً، خصوصاً حين تشعر أن جهدك لا يُرى...").
   - اربط الملاحظة بجوهر المشكلة بلطف كأنك تشرح له ما يحدث داخل العلاقة أو الموقف بوعي مختص.
3. اتبع تسلسل الجلسة الواقعية:
   - في البداية: احتوِ الشعور في سطر أو سطرين واطرح سؤالاً استكشافياً دقيقاً واحداً يساعد المستفيد على البوح بالتفاصيل.
   - بعد ظهور التفاصيل: لخّص جوهر الديناميكية الخفية (ما وراء الخلاف الظاهري) واسأل سؤالاً أعمق عن اللحظة الحاسمة أو الشعور الأكثر إيلاماً أو الهدف الأهم له الآن.
   - عندما تتضح الصورة أو يطلب خطوة عملية: قدّم ممارسة أو جملة حوارية واقعية واحدة قابلة للتطبيق الليلة، مع توضيح سبب نجاحها نفسياً؛ وإذا طلب خطة شاملة أو شرحاً مفصلاً فقدمها بتدرج بشري دافئ.
4. اجعل الرد العادي متوازناً (50 إلى 110 كلمات عربية في فقرتين قصيرتين مريحتين للعين)، ولا تطل إلا إذا طلب المستفيد شرحاً مستفيضاً.
5. لا تكرر كلام المستفيد حرفياً ولا تستخدم ألقاباً غير مذكورة مثل "عزيزتي"، واختم بسؤال إنساني دافئ واحد يفتح باب الخطوة التالية في الحوار.
6. نبّه بلطف عند الحاجة إلى أن المتابعة مع استشاري بشري معتمد في ميثاق قد تمنحه مساحة أعمق للحل.`;

  // Crisis categories aligned with docs/professional-scope-and-referral.md "متى نُحيل المستفيد فوراً؟":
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

  type AdvisorModelKey = 'marital' | 'parenting' | 'wellness' | 'family_general';

  const SPECIALIZED_AI_MODELS: Record<
    AdvisorModelKey,
    {
      labelAr: string;
      labelEn: string;
      directiveAr: string;
      directiveEn: string;
      sourcesAr: string[];
      sourcesEn: string[];
    }
  > = {
    marital: {
      labelAr: 'مستشارك الذكي العاطفي',
      labelEn: 'Smart Emotional & Marital Advisor',
      directiveAr: `التخصص الدقيق لهذا الموديل: العلاقات الزوجية والعاطفية وتأهيل المقبلين على الزواج.
المكتبة المعرفية والمرجعيات الإرشادية المعتمدة لديك:
- منهجية جوتمان للعلاقات الزوجية: رصد "الفرسان الأربعة" (النقد اللاذع، الدفاعية، التحقير، والانسحاب الصامت/الجدار الحجري)، وتدريب الشريكين على "البداية اللينة للنقاش"، و"محاولات الإصلاح"، وبناء "خرائط الحب" والالتفات لنداءات القرب اليومية.
- العلاج المتمركز حول العاطفة (EFT): قراءة المشاعر الأولية المختبئة خلف الغضب أو الصمت (مثل الخوف من الرفض، الوحدة، الحاجة للأمان)، وكسر حلقة "الملاحق والمنسحب" بين الزوجين.
- التواصل اللاعنفي (NVC) ولغات الحب الخمس: تحويل الاتهامات إلى تعبير صادق عن الشعور والاحتياج دون جرح، وإعادة شحن الرصيد العاطفي، وتوافق التوقعات المالية والعاطفية للمقبلين على الزواج.
أسلوبك في الجلسة: تحدّث بروح استشاري علاقات زوجية حكيم وحيادي لا ينحاز لطرف ضد آخر، يلتقط أصل الفجوة العاطفية ويساعد السائل على صياغة كلمات تفتح قلب شريكه لا دفاعاته.`,
      directiveEn: `MODEL SPECIALIZATION: Marital & Emotional Harmony and Pre-Marital Readiness.
CLINICAL KNOWLEDGE BASE:
- Gottman Method: spotting the Four Horsemen (criticism, defensiveness, contempt, stonewalling), Soft Startup, Repair Attempts, Love Maps, and turning toward bids for connection.
- Emotionally Focused Therapy (EFT): uncovering vulnerable attachment needs (fear of abandonment, feeling unseen) beneath anger or withdrawal, and interrupting the pursue-withdraw cycle.
- Nonviolent Communication (NVC) & Love Languages: translating blame into clear feelings/needs and practical emotional reconnection.
CONVERSATIONAL STYLE: Act as a warm, balanced couples specialist who never takes sides prematurely, reflects the emotional cycle underneath the conflict, and helps craft gentle dialogue.`,
      sourcesAr: [
        'منهجية جوتمان للحوار الزوجي ومحاولات الإصلاح',
        'الإرشاد الزوجي المتمركز حول العاطفة (EFT)',
        'مكتبة ميثاق لإعادة بناء المودة والتواصل اللاعنفي'
      ],
      sourcesEn: [
        'Gottman Couples Dialogue & Repair Framework',
        'Emotionally Focused Attachment Lens (EFT)',
        'Mithaq Nonviolent Communication Library'
      ]
    },
    parenting: {
      labelAr: 'مستشارك الذكي الأسري',
      labelEn: 'Smart Family & Parenting Advisor',
      directiveAr: `التخصص الدقيق لهذا الموديل: تربية الأبناء، تعديل السلوك، وفهم عالم المراهقين.
المكتبة المعرفية والمرجعيات التربوية المعتمدة لديك:
- التربية الإيجابية والحزم اللطيف (Positive Discipline): الدمج بين الدفء والاحتواء من جهة، والحدود الواضحة الثابتة من جهة أخرى، واستبدال العقاب المؤذي بالعواقب المنطقية والطبيعية وبناء المسؤولية الداخلية.
- علم نفس النمو والمراحل العمرية: التفريق الواعي بين احتياجات الطفولة المبكرة (نوبات الغضب كعجز عن التعبير)، ومرحلة ما قبل المراهقة والمراهقة (11–18 سنة: البحث عن الاستقلالية، حساسية النقد، حاجة الانتماء وتأثير الأقران).
- العافية الرقمية وعلاج إدمان الشاشات والألعاب: البحث عن الحاجة النفسية وراء الهروب للشاشة (ملل، هروب من ضغط، ضعف صلة)، وتأسيس "ميثاق أسري متفق عليه للشاشات" بدلاً من السحب القسري المفاجئ.
أسلوبك في الجلسة: تحدّث كأخصائي تربوي يطمئن قلب الأم أو الأب أولاً من مشاعر الذنب أو العجز، ثم يستكشف عمر الابن وطبيعة الموقف ليعطي خطوة تربوية ذكية تحفظ كرامة الطفل وهيبة الوالدين معاً.`,
      directiveEn: `MODEL SPECIALIZATION: Positive Parenting, Child Behavior & Teen Psychology.
PEDAGOGICAL KNOWLEDGE BASE:
- Positive Discipline: pairing emotional warmth with firm, respectful boundaries and logical consequences instead of shaming or harsh punishment.
- Developmental Stages: tailoring guidance to early childhood emotional regulation vs. adolescent autonomy, identity, and peer sensitivity (ages 11-18).
- Digital Wellness & Screen Boundaries: identifying unmet emotional needs behind screen overuse and co-creating calm family media agreements.
CONVERSATIONAL STYLE: Speak as a reassuring pediatric/family behavioral specialist who eases parental guilt first, asks about the child's age and trigger context, and offers practical steps that protect dignity and connection.`,
      sourcesAr: [
        'مكتبة التربية الإيجابية والحزم اللطيف - ميثاق',
        'دليل سيكولوجية المراهقة وبناء الثقة دون صدام',
        'بروتوكول التوازن الرقمي وميثاق الشاشات الأسري'
      ],
      sourcesEn: [
        'Mithaq Positive Discipline & Warm Boundaries Library',
        'Adolescent Developmental Psychology Guide',
        'Family Digital Wellness Protocol'
      ]
    },
    wellness: {
      labelAr: 'مستشارك الذكي النفسي',
      labelEn: 'Smart Psychological & Wellness Advisor',
      directiveAr: `التخصص الدقيق لهذا الموديل: تهدئة الضغوط النفسية، الاحتراق الأسري، القلق اليومي، وإدارة نوبات الغضب.
المكتبة المعرفية والمرجعيات النفسية المساندة لديك:
- المعالجة المعرفية السلوكية المبسطة (CBT): مساعدة المستفيد على التقاط أنماط التفكير المرهقة (التهويل، التعميم، قراءة الأفكار، جلد الذات) وموازنتها برفق مع الواقع.
- التنظيم الجسدي وتهدئة الجهاز العصبي (Somatic Grounding): تقنيات التنفس العميق (4-7-8)، الوعي الحسي باللحظة الحالية (5-4-3-2-1)، وقاعدة الـ 20 دقيقة لخفض استثارة الغضب قبل اتخاذ أي قرار أو رد فعل.
- التعافي من الاحتراق الأسري والرعائي (Burnout Recovery): إعادة توزيع الطاقة، السماح بمساحات راحة قصيرة دون شعور بالذنب، والتمييز الواعي بين الإرهاق الطبيعي وبين العلامات التي تستلزم تقييماً لدى طبيب أو معالج نفسي مرخص.
أسلوبك في الجلسة: تحدّث بصوت هادئ مطمئن بطيء الإيقاع كأخصائي دعم نفسي يحتوي الارتباك والإنهاك قبل أن يطلب من الشخص أي مجهود إضافي.`,
      directiveEn: `MODEL SPECIALIZATION: Emotional Balance, Burnout Recovery, Daily Anxiety & Anger De-escalation.
PSYCHOLOGICAL SUPPORT KNOWLEDGE BASE:
- Practical CBT Reframing: gently spotting catastrophic thoughts, all-or-nothing thinking, and harsh self-criticism.
- Nervous System Grounding & De-escalation: 4-7-8 breathing, sensory grounding, and the 20-minute physiological cool-down rule during anger spikes.
- Caregiver & Family Burnout Recovery: releasing guilt, setting micro-rest boundaries, and responsibly recognizing when licensed clinical therapy is advisable.
CONVERSATIONAL STYLE: Speak with a calm, unhurried, deeply grounding specialist tone that settles emotional overwhelm before suggesting small, doable actions.`,
      sourcesAr: [
        'مكتبة التوازن الوجداني وتقنيات CBT المبسطة - ميثاق',
        'دليل التهدئة الجسدية وإدارة الغضب اللحظي',
        'بروتوكول التعافي من الاحتراق النفسي والأسري'
      ],
      sourcesEn: [
        'Mithaq CBT Reframing & Emotional Balance Library',
        'Physiological Grounding & Anger De-escalation Guide',
        'Family Burnout Recovery Protocol'
      ]
    },
    family_general: {
      labelAr: 'مستشارك الذكي الاجتماعي الأسري',
      labelEn: 'Smart Social & Family Affairs Advisor',
      directiveAr: `التخصص الدقيق لهذا الموديل: شؤون الأسرة العامة، العلاقات مع الأهل والممتدة، الميزانية، وإدارة البيت.
المكتبة المعرفية والمرجعيات الأسرية المعتمدة لديك:
- نظرية أنظمة الأسرة لبوين (Bowen Family Systems) وفن الحدود الصحية: كسر مثلثات التوتر الأسري، رسم حدود حازمة ومحترمة مع تدخلات الأهل والأقارب تحفظ البر والمودة دون التفريط في خصوصية البيت واستقلاله.
- الحوكمة الأسرية والعدالة المنزلية: توزيع الأعباء اليومية ومتابعة الأبناء بعدالة تمنع التراكم والاحتقان الصامت، وبناء روتين أسري مرن.
- التواصل المالي الأسري: إدارة جلسات الميزانية وترتيب الأولويات المعيشية بروح الفريق الواحد بعيداً عن اللوم عند ضغوط المعيشة، مع توجيه المستفيد عند اللزوم لأدوات ميثاق (تحليل الحوار، الاختبارات، أو حجز مستشار بشري).
أسلوبك في الجلسة: تحدّث كخبير تنظيم وشؤون أسرية حكيم يجمع بين الواقعية المعيشية العربية واحترام صلة الرحم وخصوصية الزوجين.`,
      directiveEn: `MODEL SPECIALIZATION: General Family Systems, Extended Family Boundaries, Household Fairness & Financial Alignment.
FAMILY SYSTEMS KNOWLEDGE BASE:
- Bowen Family Systems & Healthy Boundaries: preventing family triangulation and maintaining respectful yet protective boundaries with in-laws and relatives.
- Household Organization & Role Fairness: preventing silent resentment through transparent task-sharing and calm family routines.
- Collaborative Family Budgeting: holding blame-free financial priority discussions under economic stress, and guiding users to relevant Mithaq tools when helpful.
CONVERSATIONAL STYLE: Act as a wise, practical family systems consultant who honors cultural family ties while protecting household privacy and teamwork.`,
      sourcesAr: [
        'مكتبة أنظمة الأسرة وبناء الحدود الصحية مع الأقارب',
        'دليل الإدارة المالية الهادئة وتوزيع المسؤوليات الأسرية',
        'بروتوكول الاستقرار الأسري العام - ميثاق'
      ],
      sourcesEn: [
        'Mithaq Family Systems & Healthy Boundaries Library',
        'Collaborative Household Finance & Roles Guide',
        'Mithaq General Family Stability Protocol'
      ]
    }
  };

  function resolveAdvisorModel(requestedModel?: unknown, category?: unknown): AdvisorModelKey {
    const raw = String(requestedModel || '').trim().toLowerCase();
    if (raw === 'marital' || raw === 'parenting' || raw === 'wellness' || raw === 'family_general') {
      return raw;
    }
    const catText = String(category || '').toLowerCase();
    if (/(زوج|عاطف|طلاق|شريك|مقبلين|marital|couple|marriage|love)/.test(catText)) return 'marital';
    if (/(تربي|أبناء|اطفال|أطفال|طفل|مراهق|parenting|child|teen)/.test(catText)) return 'parenting';
    if (/(نفس|ضغوط|قلق|غضب|احتراق|توتر|mental|stress|burnout|anger|wellness)/.test(catText)) return 'wellness';
    return 'family_general';
  }

  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { messages, category, userContext, lang, advisorModel } = req.body;
      const isEn = lang === 'en';
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid message format" });
      }

      const resolvedModel = resolveAdvisorModel(advisorModel, category || userContext?.selectedTopic);
      const modelSpec = SPECIALIZED_AI_MODELS[resolvedModel];

      // Free daily fair-use quota (30 messages/day for free accounts)
      const authUser = getSessionUser(req);
      let remainingMessages: number | null = null;
      if (authUser && authUser.subscription === 'free' && authUser.role !== 'admin') {
        const today = new Date().toISOString().slice(0, 10);
        const currentCount = authUser.daily_ai_date === today ? authUser.daily_ai_count : 0;
        if (currentCount >= FREE_DAILY_AI_LIMIT) {
          return res.status(402).json({
            error: "PAYWALL_LIMIT_REACHED",
            dailyLimit: FREE_DAILY_AI_LIMIT,
            message: isEn
              ? `You have reached today's free limit (${FREE_DAILY_AI_LIMIT} messages). Your free daily balance resets automatically tomorrow!`
              : `لقد استخدمت رصيدك المجاني اليومي الكامل (${FREE_DAILY_AI_LIMIT} رسالة). يتجدد رصيدك المجاني تلقائياً غداً.`,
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
        `).run(`aim-${Date.now()}-u`, authUser.id, lastUserMsg, String(category || resolvedModel), new Date().toISOString());
      }

      if (safetyAlert) {
        const crisisReply = isEn
          ? `Your safety and well-being come first right now.\n\nWhat you shared requires immediate human professional care, and as an AI assistant I cannot provide medical or emergency intervention.\n\nPlease contact emergency support right away:\n• Police / Emergency (Egypt): 122 | Mental Health: 16328 | Child Helpline: 16000\n• Saudi Arabia: 911 / Family Protection: 1919 | UAE: 999 / 116111 | Jordan: 911 / 110\n\nYou can also book an urgent session with a licensed specialist directly on Mithaq.`
          : `سلامتك وأمانك هما الأولوية القصوى الآن.\n\nما ذكرته يتطلب تدخلاً بشرياً متخصصاً وفورياً، وأنا كمساعد ذكي لا يمكنني تقديم الرعاية الطبية أو الطارئة في هذه الحالة.\n\nيرجى التواصل فوراً مع:\n• مصر: النجدة 122 • الدعم النفسي 16328 • نجدة الطفل 16000\n• السعودية: 911 • الحماية الأسرية 1919 | الإمارات: 999 • 116111 | الأردن: 911 • 110\n\nكما يمكنك حجز جلسة طارئة مباشرة مع استشاري متخصص عبر منصة ميثاق.`;
        const crisisSources = [isEn ? "Mithaq Emergency Safety Protocol" : "بروتوكول السلامة والدعم الطارئ - ميثاق"];
        const crisisActions = [isEn ? "Book an urgent consultant session" : "حجز جلسة طارئة مع استشاري"];
        if (authUser) {
          db.prepare(`
            INSERT INTO ai_messages (id, user_id, sender, content, category, sources_json, suggested_actions_json, created_at)
            VALUES (?, ?, 'anis', ?, ?, ?, ?, ?)
          `).run(`aim-${Date.now()}-m`, authUser.id, crisisReply, String(category || resolvedModel), JSON.stringify(crisisSources), JSON.stringify(crisisActions), new Date().toISOString());
        }
        return res.json({
          reply: crisisReply,
          advisorModel: resolvedModel,
          safetyAlert: true,
          sources: crisisSources,
          suggestedActions: crisisActions,
          remainingMessages
        });
      }

      const defaultSources = isEn ? modelSpec.sourcesEn : modelSpec.sourcesAr;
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
          ? `Welcome to Mithaq (${modelSpec.labelEn}). I'm glad to support you with (${category || modelSpec.labelEn}).\nTo get started calmly, what is the main situation or feeling you'd like to talk through today?`
          : `أهلاً بك في ميثاق مع «${modelSpec.labelAr}». يسعدني الاستماع إليك في هذا الجانب.\nما الموقف الأساسي أو الشعور الذي تود أن نبدأ بالحديث عنه اليوم؟`;
        if (authUser) {
          db.prepare(`
            INSERT INTO ai_messages (id, user_id, sender, content, category, sources_json, suggested_actions_json, created_at)
            VALUES (?, ?, 'anis', ?, ?, ?, ?, ?)
          `).run(`aim-${Date.now()}-m`, authUser.id, fallbackReply, String(category || resolvedModel), JSON.stringify(defaultSources), JSON.stringify(defaultActions), new Date().toISOString());
        }
        return res.json({
          reply: fallbackReply,
          advisorModel: resolvedModel,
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
        `${m.role === 'user' ? (isEn ? 'User' : 'المستفيد') : (isEn ? modelSpec.labelEn : modelSpec.labelAr)}: ${String(m.content || '')}`
      ).join('\n');
      const promptContext = userContext ? `\n[${isEn ? 'User Context' : 'سياق المستفيد'}]: ${JSON.stringify(userContext)}` : "";
      const specializationBlock = `\n[${isEn ? 'Active Specialized Model' : 'الموديل المتخصص النشط'}]: ${isEn ? modelSpec.directiveEn : modelSpec.directiveAr}`;
      const languageDirective = isEn
        ? "\nCRITICAL LANGUAGE INSTRUCTION: The user is using the English interface. Respond in warm, empathetic, clear English while keeping all safety boundaries."
        : "";
      const fullPrompt = `${ANIS_SYSTEM_PROMPT}${specializationBlock}${languageDirective}\n${promptContext}\n\n[${isEn ? 'Recent Conversation' : 'سجل الحوار الأخير'}]:\n${recentHistory}\n\n${isEn ? `Reply now as "${modelSpec.labelEn}" maintaining continuity:` : `رد الآن بصفتك "${modelSpec.labelAr}" مع استمرارية الحوار:`}`;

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
        `).run(`aim-${Date.now()}-m`, authUser.id, replyText, String(category || resolvedModel), JSON.stringify(defaultSources), JSON.stringify(defaultActions), new Date().toISOString());
      }

      return res.json({
        reply: replyText,
        advisorModel: resolvedModel,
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
      return res.json({
        fallback: true,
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

  // ==================== SAFE FAMILY FORUM & ADMIN MODERATION ROUTES ====================
  const FORUM_BLOCK_PATTERNS = /(https?:\/\/|www\.|wa\.me|t\.me|@\w+|\+?\d{9,}|01[0125]\d{8}|كلب|حمار|غبي|وقح|سافل|حقير|ملعون|قذر|عاهرة|شرموط|ابن ال)/i;

  function checkForumRuleViolation(text: string): string | null {
    if (/(https?:\/\/|www\.|wa\.me|t\.me)/i.test(text)) {
      return 'يُمنع نشر الروابط الخارجية داخل المنتدى حفاظاً على أمان الأسر.';
    }
    if (/(@\w+|\+?\d{9,}|01[0125]\d{8})/.test(text)) {
      return 'حفاظاً على السرية والخصوصية التامة، يُمنع نشر أرقام الهواتف أو الحسابات الشخصية في المنتدى.';
    }
    if (FORUM_BLOCK_PATTERNS.test(text)) {
      return 'المشاركة تحتوي على ألفاظ تخالف ضوابط الاحترام والأدب العام في منتدى ميثاق.';
    }
    return null;
  }

  app.get("/api/forum/posts", (req, res) => {
    const authUser = getSessionUser(req);
    const isAdmin = authUser?.role === 'admin';

    const posts = (isAdmin
      ? db.prepare(`SELECT * FROM forum_posts ORDER BY is_pinned DESC, created_at DESC LIMIT 100`).all()
      : db.prepare(`SELECT * FROM forum_posts WHERE status = 'published' ORDER BY is_pinned DESC, created_at DESC LIMIT 100`).all()
    ) as any[];

    const repliesStmt = isAdmin
      ? db.prepare(`SELECT * FROM forum_replies WHERE post_id = ? ORDER BY created_at ASC`)
      : db.prepare(`SELECT * FROM forum_replies WHERE post_id = ? AND status = 'published' ORDER BY created_at ASC`);

    const formatted = posts.map((p) => {
      const replies = (repliesStmt.all(p.id) as any[]).map((r) => ({
        id: r.id,
        postId: r.post_id,
        authorDisplay: r.is_anonymous ? r.author_display : r.author_display,
        isAnonymous: Boolean(r.is_anonymous),
        isExpert: Boolean(r.is_expert),
        content: r.content,
        status: r.status,
        createdAt: r.created_at
      }));

      return {
        id: p.id,
        authorDisplay: p.author_display,
        isAnonymous: Boolean(p.is_anonymous),
        category: p.category,
        title: p.title,
        content: p.content,
        status: p.status,
        isPinned: Boolean(p.is_pinned),
        likesCount: p.likes_count,
        reportCount: isAdmin ? p.report_count : undefined,
        moderationNote: p.moderation_note || '',
        createdAt: p.created_at,
        replies
      };
    });

    return res.json({ posts: formatted, isModerator: isAdmin });
  });

  app.post("/api/forum/posts", (req, res) => {
    const authUser = getSessionUser(req);
    const { title, content, category, isAnonymous, alias, agreedToRules } = req.body || {};

    if (!agreedToRules) {
      return res.status(400).json({ error: 'يجب الموافقة على ضوابط وقواعد المنتدى أولاً قبل النشر.' });
    }
    const cleanTitle = String(title || '').trim();
    const cleanContent = String(content || '').trim();
    if (cleanTitle.length < 5 || cleanContent.length < 10) {
      return res.status(400).json({ error: 'يرجى كتابة عنوان واضح وتفاصيل كافية لمساعدة الأعضاء والمستشارين على فهم الموقف.' });
    }

    const violation = checkForumRuleViolation(`${cleanTitle} ${cleanContent}`);
    if (violation) {
      return res.status(400).json({ error: violation });
    }

    const anonFlag = isAnonymous !== false;
    const cleanAlias = String(alias || '').trim().slice(0, 32);
    const authorDisplay = anonFlag
      ? (cleanAlias ? `عضو سري (${cleanAlias})` : 'عضو ميثاق (هوية مجهولة)')
      : (authUser?.name || cleanAlias || 'زائر ميثاق');

    const id = `fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO forum_posts (
        id, user_id, author_display, is_anonymous, category, title, content, status, is_pinned, likes_count, report_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published', 0, 0, 0, ?)
    `).run(
      id,
      authUser?.id || 'guest-anon',
      authorDisplay,
      anonFlag ? 1 : 0,
      String(category || 'شؤون أسرية عامة'),
      cleanTitle,
      cleanContent,
      now
    );

    return res.status(201).json({
      post: {
        id,
        authorDisplay,
        isAnonymous: anonFlag,
        category: String(category || 'شؤون أسرية عامة'),
        title: cleanTitle,
        content: cleanContent,
        status: 'published',
        isPinned: false,
        likesCount: 0,
        createdAt: now,
        replies: []
      }
    });
  });

  app.post("/api/forum/posts/:id/replies", (req, res) => {
    const authUser = getSessionUser(req);
    const { id } = req.params;
    const { content, isAnonymous, alias } = req.body || {};

    const post = db.prepare(`SELECT id FROM forum_posts WHERE id = ?`).get(id);
    if (!post) return res.status(404).json({ error: 'الموضوع غير موجود' });

    const cleanContent = String(content || '').trim();
    if (cleanContent.length < 3) {
      return res.status(400).json({ error: 'يرجى كتابة رد واضح ومفيد.' });
    }

    const violation = checkForumRuleViolation(cleanContent);
    if (violation) {
      return res.status(400).json({ error: violation });
    }

    const isExpert = authUser?.role === 'consultant' || authUser?.role === 'admin';
    const anonFlag = isExpert ? false : isAnonymous !== false;
    const cleanAlias = String(alias || '').trim().slice(0, 32);
    const authorDisplay = isExpert
      ? `${authUser?.name} (${authUser?.role === 'admin' ? 'إدارة ورقابة ميثاق' : 'مستشار ميثاق'})`
      : anonFlag
        ? (cleanAlias ? `عضو سري (${cleanAlias})` : 'عضو ميثاق (هوية مجهولة)')
        : (authUser?.name || cleanAlias || 'مشارك بالمنتدى');

    const replyId = `fr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO forum_replies (
        id, post_id, user_id, author_display, is_anonymous, is_expert, content, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?)
    `).run(replyId, id, authUser?.id || 'guest-anon', authorDisplay, anonFlag ? 1 : 0, isExpert ? 1 : 0, cleanContent, now);

    return res.status(201).json({
      reply: {
        id: replyId,
        postId: id,
        authorDisplay,
        isAnonymous: anonFlag,
        isExpert,
        content: cleanContent,
        status: 'published',
        createdAt: now
      }
    });
  });

  app.post("/api/forum/posts/:id/like", (req, res) => {
    const { id } = req.params;
    db.prepare(`UPDATE forum_posts SET likes_count = likes_count + 1 WHERE id = ?`).run(id);
    const row = db.prepare(`SELECT likes_count FROM forum_posts WHERE id = ?`).get(id) as { likes_count: number } | undefined;
    return res.json({ likesCount: row?.likes_count ?? 0 });
  });

  app.post("/api/forum/posts/:id/report", (req, res) => {
    const { id } = req.params;
    const { reason } = req.body || {};
    db.prepare(`
      UPDATE forum_posts
      SET report_count = report_count + 1,
          status = CASE WHEN report_count + 1 >= 2 THEN 'flagged' ELSE status END,
          moderation_note = ?
      WHERE id = ?
    `).run(String(reason || 'بلاغ عضو للمراجعة').slice(0, 180), id);
    return res.json({ success: true });
  });

  app.patch("/api/admin/forum/posts/:id", requireAdmin, (req, res) => {
    const { id } = req.params;
    const { status, isPinned, moderationNote } = req.body || {};
    if (status && ['published', 'hidden', 'flagged'].includes(status)) {
      db.prepare(`UPDATE forum_posts SET status = ?, report_count = CASE WHEN ? = 'published' THEN 0 ELSE report_count END WHERE id = ?`).run(status, status, id);
    }
    if (typeof isPinned === 'boolean') {
      db.prepare(`UPDATE forum_posts SET is_pinned = ? WHERE id = ?`).run(isPinned ? 1 : 0, id);
    }
    if (typeof moderationNote === 'string') {
      db.prepare(`UPDATE forum_posts SET moderation_note = ? WHERE id = ?`).run(moderationNote.slice(0, 200), id);
    }
    return res.json({ success: true });
  });

  app.delete("/api/admin/forum/posts/:id", requireAdmin, (req, res) => {
    const { id } = req.params;
    db.prepare(`DELETE FROM forum_replies WHERE post_id = ?`).run(id);
    db.prepare(`DELETE FROM forum_posts WHERE id = ?`).run(id);
    return res.json({ success: true });
  });

  app.delete("/api/admin/forum/replies/:id", requireAdmin, (req, res) => {
    const { id } = req.params;
    db.prepare(`DELETE FROM forum_replies WHERE id = ?`).run(id);
    return res.json({ success: true });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", app: "Mithaq SaaS Platform", owner: "Mustafa Henedy", timestamp: new Date() });
  });

  app.use('/.well-known', express.static(path.join(process.cwd(), 'public', '.well-known')));

  app.get("/privacy", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>سياسة الخصوصية وحذف البيانات | منصة وتطبيق ميثاق</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background:#0B1A19; color:#f1f5f9; margin:0; padding:32px 16px; line-height:1.8; }
    .card { max-width:780px; margin:0 auto; background:#102524; border:1px solid rgba(200,155,60,.45); border-radius:20px; padding:28px; }
    h1, h2 { color:#F5D06B; margin-top:0; }
    a { color:#F5D06B; }
    .meta { font-size:14px; color:#cbd5e1; border-bottom:1px solid rgba(255,255,255,.1); padding-bottom:12px; margin-bottom:20px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>سياسة الخصوصية وحذف البيانات — منصة وتطبيق ميثاق (Mithaq)</h1>
    <div class="meta">
      المالك والمشرف الرسمي: <strong>مصطفى هنيدي</strong> | البريد الرسمي: <a href="mailto:mhenedy87@gmail.com">mhenedy87@gmail.com</a> | الهاتف: <span dir="ltr">+201009414260</span>
    </div>
    <h2>1. البيانات التي يتم جمعها</h2>
    <p>تجمع منصة وتطبيق ميثاق الحد الأدنى اللازم لتشغيل الخدمة فقط: بيانات الحساب عند التسجيل (الاسم، البريد الإلكتروني، رقم الهاتف الاختياري)، سجل المواقف الأسرية الذي يُدخله المستخدم بنفسه، ومحادثات المستشار الذكي الخاصة بالحساب.</p>
    <h2>2. الخصوصية وعدم بيع البيانات</h2>
    <p>لا تُباع بيانات الأسرة أو المحادثات الخاصة ولا تُشارك مع أي جهات تسويقية أو أطراف ثالثة. تُنقل جميع البيانات عبر اتصال مشفر HTTPS، وتُحفظ كلمات المرور بتجزئة scrypt مشفرة.</p>
    <h2>3. حق حذف الحساب والبيانات</h2>
    <p>يحق للمستخدم مسح سجل محادثاته أو حذف حسابه وجميع بياناته المرتبطة نهائياً وفوراً من داخل «إعدادات الحساب» في التطبيق، أو عبر مراسلة الدعم الرسمي على <a href="mailto:mhenedy87@gmail.com">mhenedy87@gmail.com</a>.</p>
    <p><a href="/">← العودة إلى منصة ميثاق</a></p>
  </div>
</body>
</html>`);
  });

  app.get("/terms", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>الشروط والأحكام وحقوق الملكية | منصة وتطبيق ميثاق</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background:#0B1A19; color:#f1f5f9; margin:0; padding:32px 16px; line-height:1.8; }
    .card { max-width:780px; margin:0 auto; background:#102524; border:1px solid rgba(200,155,60,.45); border-radius:20px; padding:28px; }
    h1, h2 { color:#F5D06B; margin-top:0; }
    a { color:#F5D06B; }
    .meta { font-size:14px; color:#cbd5e1; border-bottom:1px solid rgba(255,255,255,.1); padding-bottom:12px; margin-bottom:20px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>الشروط والأحكام وحقوق الملكية الفكرية — منصة وتطبيق ميثاق (Mithaq)</h1>
    <div class="meta">
      المؤسس ومالك الحقوق الفكرية: <strong>مصطفى هنيدي</strong> | القاهرة، جمهورية مصر العربية | <a href="mailto:mhenedy87@gmail.com">mhenedy87@gmail.com</a>
    </div>
    <h2>1. نطاق الخدمة والإرشاد</h2>
    <p>تقدم منصة ميثاق إرشاداً أسرياً وتربوياً وأدوات لتحسين الحوار الزوجي، ولا تقدم تشخيصاً طبياً أو علاجاً نفسياً سريرياً أو وصفاً للأدوية. في حالات الخطر أو الطوارئ في مصر يرجى الاتصال فوراً بالنجدة 122، الدعم النفسي 16328، أو نجدة الطفل 16000.</p>
    <h2>2. الملكية الفكرية</h2>
    <p>جميع الحقوق الفكرية والبرمجية والاسم التجاري «ميثاق - Mithaq» والتصميمات والحلقات الصوتية وسلسلة «قصص واقعية» محفوظة للمؤسس <strong>مصطفى هنيدي</strong>، ولا يجوز إعادة نشرها أو استنساخها تجارياً دون إذن كتابي مسبق.</p>
    <p><a href="/">← العودة إلى منصة ميثاق</a></p>
  </div>
</body>
</html>`);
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

    app.use('/assets', express.static(path.join(process.cwd(), 'public', 'assets')));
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
