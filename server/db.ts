// @ts-ignore - node:sqlite is built into Node.js v22+
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'mithaq.db');
export const RESOLVED_DB_PATH = process.env.DB_PATH?.trim() || DEFAULT_DB_PATH;
const DB_DIR = path.dirname(RESOLVED_DB_PATH);
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

export const db = new DatabaseSync(RESOLVED_DB_PATH);

// Enable WAL mode for better concurrency
db.exec('PRAGMA journal_mode = WAL;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHash] = stored.split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL DEFAULT '+20 100 000 0000',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      subscription TEXT NOT NULL DEFAULT 'free',
      subscription_expires_at TEXT,
      avatar TEXT NOT NULL,
      streak_days INTEGER NOT NULL DEFAULT 1,
      daily_ai_count INTEGER NOT NULL DEFAULT 0,
      daily_ai_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_payment_id TEXT,
      amount_halalas INTEGER NOT NULL,
      vat_halalas INTEGER NOT NULL,
      total_halalas INTEGER NOT NULL,
      platform_commission_halalas INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'EGP',
      method TEXT NOT NULL,
      source_type TEXT NOT NULL,
      reference_id TEXT NOT NULL,
      billing_cycle TEXT,
      metadata_json TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      invoice_number TEXT,
      created_at TEXT NOT NULL,
      paid_at TEXT
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      user_avatar TEXT NOT NULL,
      consultant_id TEXT NOT NULL,
      consultant_name TEXT NOT NULL,
      consultant_avatar TEXT NOT NULL,
      consultant_title TEXT NOT NULL,
      specialty_ar TEXT NOT NULL,
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      format TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      price_sar INTEGER NOT NULL,
      commission_sar INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      payment_id TEXT,
      meeting_link TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bank_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      bank_name TEXT NOT NULL,
      account_holder TEXT NOT NULL,
      iban TEXT NOT NULL,
      payout_schedule TEXT NOT NULL DEFAULT 'weekly',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payouts (
      id TEXT PRIMARY KEY,
      reference TEXT NOT NULL,
      amount_sar INTEGER NOT NULL,
      method TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS consultant_applications (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS family_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      event_date TEXT NOT NULL,
      category TEXT NOT NULL,
      parties TEXT NOT NULL,
      tension_level INTEGER NOT NULL DEFAULT 3,
      status TEXT NOT NULL DEFAULT 'open',
      description TEXT NOT NULL,
      resolution_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '',
      sources_json TEXT,
      suggested_actions_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ad_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      ads_enabled INTEGER NOT NULL DEFAULT 1,
      adsense_client_id TEXT NOT NULL DEFAULT '',
      adsense_slot_banner TEXT NOT NULL DEFAULT '',
      adsense_slot_card TEXT NOT NULL DEFAULT '',
      sponsor_name TEXT NOT NULL DEFAULT '',
      sponsor_title TEXT NOT NULL DEFAULT '',
      sponsor_description TEXT NOT NULL DEFAULT '',
      sponsor_cta TEXT NOT NULL DEFAULT '',
      sponsor_url TEXT NOT NULL DEFAULT '',
      sponsor_email TEXT NOT NULL DEFAULT 'mhenedy87@gmail.com',
      sponsor_badge TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS forum_posts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      author_display TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 1,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      likes_count INTEGER NOT NULL DEFAULT 0,
      report_count INTEGER NOT NULL DEFAULT 0,
      moderation_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS forum_replies (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      author_display TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 1,
      is_expert INTEGER NOT NULL DEFAULT 0,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL
    );
  `);

  // Ensure session secret exists
  const existingSecret = db.prepare('SELECT value FROM settings WHERE key = ?').get('session_secret') as { value: string } | undefined;
  if (!existingSecret) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(
      'session_secret',
      crypto.randomBytes(32).toString('hex')
    );
  }

  // Ensure personal bank / InstaPay columns exist on bank_settings
  const bankCols = db.prepare('PRAGMA table_info(bank_settings)').all() as { name: string }[];
  const bankColNames = new Set(bankCols.map((c) => c.name));
  if (!bankColNames.has('instapay_handle')) {
    db.exec("ALTER TABLE bank_settings ADD COLUMN instapay_handle TEXT NOT NULL DEFAULT '';");
  }
  if (!bankColNames.has('account_number')) {
    db.exec("ALTER TABLE bank_settings ADD COLUMN account_number TEXT NOT NULL DEFAULT '';");
  }
  if (!bankColNames.has('swift_code')) {
    db.exec("ALTER TABLE bank_settings ADD COLUMN swift_code TEXT NOT NULL DEFAULT '';");
  }
  if (!bankColNames.has('direct_transfer_enabled')) {
    db.exec("ALTER TABLE bank_settings ADD COLUMN direct_transfer_enabled INTEGER NOT NULL DEFAULT 1;");
  }

  // Seed default empty bank settings row (admin fills their own personal bank/InstaPay details)
  const bankRow = db.prepare('SELECT * FROM bank_settings WHERE id = 1').get() as any;
  if (!bankRow) {
    db.prepare(`
      INSERT INTO bank_settings (id, bank_name, account_holder, iban, account_number, instapay_handle, direct_transfer_enabled, payout_schedule, updated_at)
      VALUES (1, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      '',
      '',
      '',
      '',
      '',
      'weekly',
      new Date().toISOString()
    );
  } else if (
    bankRow.iban === 'EG380019000500000000263180002' ||
    bankRow.iban === 'EG380002000156789012345180002'
  ) {
    // Clear legacy sample placeholder IBAN so customers never transfer to a placeholder account
    db.prepare(`
      UPDATE bank_settings
      SET bank_name = '', account_holder = '', iban = '', updated_at = ?
      WHERE id = 1
    `).run(new Date().toISOString());
  }

  // Seed default ad settings row (admin can configure Google AdSense & Direct Sponsors)
  const adRow = db.prepare('SELECT id FROM ad_settings WHERE id = 1').get();
  if (!adRow) {
    db.prepare(`
      INSERT INTO ad_settings (
        id, ads_enabled, adsense_client_id, adsense_slot_banner, adsense_slot_card,
        sponsor_name, sponsor_title, sponsor_description, sponsor_cta, sponsor_url,
        sponsor_email, sponsor_badge, updated_at
      ) VALUES (1, 1, '', '', '', '', '', '', '', '', 'mhenedy87@gmail.com', '', ?)
    `).run(new Date().toISOString());
  }

  // Seed initial Safe Family Forum posts if empty
  const forumCount = db.prepare('SELECT COUNT(*) as cnt FROM forum_posts').get() as { cnt: number };
  if (forumCount.cnt === 0) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO forum_posts (
        id, user_id, author_display, is_anonymous, category, title, content, status, is_pinned, likes_count, report_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, 0, ?)
    `).run(
      'fp-pinned-rules',
      'system',
      'إدارة ورقابة ميثاق',
      0,
      'قواعد وضوابط المنتدى',
      'مرحباً بكم في منتدى مجتمع الأسرة الآمن — الخصوصية والاحترام أولاً',
      'يمكنك هنا المشاركة باسمك أو بهوية مجهولة تماماً دون أي حرج. يُمنع منعاً باتاً نشر أرقام الهواتف أو الروابط الإعلانية أو التجريح أو تشخيص الأدوية، وتخضع جميع المشاركات لرقابة إدارة ميثاق لحماية خصوصية كل أسرة.',
      1,
      24,
      now
    );

    db.prepare(`
      INSERT INTO forum_posts (
        id, user_id, author_display, is_anonymous, category, title, content, status, is_pinned, likes_count, report_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published', 0, ?, 0, ?)
    `).run(
      'fp-seed-1',
      'seed-user-1',
      'عضو سري (أم لمراهق)',
      1,
      'تربية الأبناء والمراهقين',
      'ابني عمره 14 سنة وأصبح سريع الغضب ويرفض الجلوس معنا، كيف أحتويه؟',
      'أشعر أنه يبتعد عنا تدريجياً ويقضي أغلب وقته في غرفته مع الهاتف، وأخشى أن أضغط عليه فيعاند أكثر. هل من تجربة أو نصيحة هادئة جربتموها؟',
      15,
      now
    );

    db.prepare(`
      INSERT INTO forum_replies (
        id, post_id, user_id, author_display, is_anonymous, is_expert, content, status, created_at
      ) VALUES (?, ?, ?, ?, 0, 1, ?, 'published', ?)
    `).run(
      'fr-seed-1',
      'fp-seed-1',
      'consultant-seed',
      'مستشارك الذكي الأسري',
      'في عمر 14 سنة يبحث المراهق عن الاستقلالية والشعور بالثقة. ابدئي بدعوة خفيفة لنشاط يحبه بعيداً عن النصائح المباشرة، وتحدثا 10 دقائق يومياً في أمور تهمه هو دون استجواب.',
      now
    );
  }

  // Normalize any previously persisted seed/appointment names to the current smart advisor titles
  db.prepare("UPDATE forum_replies SET author_display = 'مستشارك الذكي الأسري' WHERE id = 'fr-seed-1' OR author_display LIKE '%مصطفى%' OR author_display LIKE '%روض%' OR author_display LIKE '%إمام%'").run();
  db.prepare("UPDATE appointments SET consultant_name = 'مستشارك الذكي العاطفي' WHERE consultant_id = 'c-101' OR consultant_name LIKE '%روض%'").run();
  db.prepare("UPDATE appointments SET consultant_name = 'مستشارك الذكي الأسري' WHERE consultant_id = 'c-102' OR consultant_name LIKE '%مصطفى%'").run();
  db.prepare("UPDATE appointments SET consultant_name = 'مستشارك الذكي النفسي' WHERE consultant_id = 'c-103' OR consultant_name LIKE '%إمام%'").run();

  // Clean up any synthetic seed financial rows from earlier demo setups so analytics reflect real transactions only
  db.prepare("DELETE FROM payments WHERE id IN ('pay-seed-1', 'pay-seed-2', 'pay-seed-3')").run();
  db.prepare("DELETE FROM payouts WHERE id IN ('po-1', 'po-2', 'po-3', 'po-4')").run();

  // Seed explicitly configured accounts only. Never ship credentials in source code.
  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (userCount.cnt === 0) {
    const now = new Date().toISOString();
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, phone, password_hash, role, subscription, avatar, streak_days, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const configuredAccounts = [
      {
        id: 'usr-admin-configured',
        name: process.env.ADMIN_NAME || 'إدارة منصة ميثاق',
        email: process.env.ADMIN_EMAIL,
        phone: process.env.ADMIN_PHONE || '',
        password: process.env.ADMIN_PASSWORD,
        role: 'admin',
        subscription: 'vip',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        streakDays: 0
      },
      {
        id: 'usr-consultant-configured',
        name: process.env.CONSULTANT_NAME || 'مستشار ميثاق',
        email: process.env.CONSULTANT_EMAIL,
        phone: process.env.CONSULTANT_PHONE || '',
        password: process.env.CONSULTANT_PASSWORD,
        role: 'consultant',
        subscription: 'plus',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        streakDays: 0
      }
    ] as const;

    for (const account of configuredAccounts) {
      if (!account.email || !account.password) continue;
      insertUser.run(
        account.id,
        account.name,
        account.email.trim().toLowerCase(),
        account.phone,
        hashPassword(account.password),
        account.role,
        account.subscription,
        account.avatar,
        account.streakDays,
        now
      );
    }
  }

  // Seed pending consultant applications
  const appCount = db.prepare('SELECT COUNT(*) as cnt FROM consultant_applications').get() as { cnt: number };
  if (appCount.cnt === 0) {
    const insertApp = db.prepare(`
      INSERT INTO consultant_applications (id, name, title, status, created_at)
      VALUES (?, ?, ?, 'pending', ?)
    `);
    const now = new Date().toISOString();
    insertApp.run('p1', 'أ. سارة الدوسري', 'ماجستير عالي في الإرشاد النفسي والأسري', now);
    insertApp.run('p2', 'أ. فيصل القحطاني', 'ماجستير التوجيه والتربية الإيجابية', now);
  }
}

export function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET !== 'CHANGE_ME_TO_A_RANDOM_SECRET') {
    return process.env.SESSION_SECRET;
  }
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('session_secret') as { value: string } | undefined;
  if (row?.value) return row.value;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET is not configured and no persisted session secret exists');
  }

  const generatedSecret = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('session_secret', generatedSecret);
  return generatedSecret;
}
