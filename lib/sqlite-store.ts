import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { visiblePane, type Pane } from "./pane";

const deriveKey = promisify(scrypt);
const sessionCookie = "pane_session";
const sessionAge = 60 * 60 * 24 * 30;
let database: DatabaseSync | undefined;

function db() {
  if (database) return database;
  const path = process.env.PANE_DB_PATH || join(process.cwd(), ".pane", "pane.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const opened = new DatabaseSync(path);
  opened.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS panes (
      account INTEGER PRIMARY KEY REFERENCES accounts(id), slug TEXT UNIQUE NOT NULL,
      draft TEXT NOT NULL, published TEXT, first_published_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS pane_metrics (
      slug TEXT NOT NULL REFERENCES panes(slug) ON DELETE CASCADE,
      day TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, clicks INTEGER NOT NULL DEFAULT 0,
      sessions INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (slug, day)
    );
  `);
  if (!opened.prepare("PRAGMA table_info(panes)").all().some((column) => column.name === "first_published_at")) {
    opened.exec("ALTER TABLE panes ADD COLUMN first_published_at INTEGER");
  }
  database = opened;
  return database;
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function accountId() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  await io();
  const row = db().prepare("SELECT account FROM sessions WHERE token = ? AND expires > ?").get(tokenHash(token), Date.now());
  return typeof row?.account === "number" ? row.account : null;
}

export async function authenticate(email: string, password: string, create: boolean) {
  const account = db().prepare("SELECT id, password FROM accounts WHERE email = ?").get(email) as
    { id: number; password: string } | undefined;
  if (create && account) return "That email already has an account. Sign in instead.";

  const [salt, hash] = account?.password.split(":") ?? [randomBytes(16).toString("hex"), "".padStart(128, "0")];
  const key = await deriveKey(password, salt, 64) as Buffer;
  let id: number;
  if (create) {
    const result = db().prepare("INSERT OR IGNORE INTO accounts (email, password) VALUES (?, ?)").run(email, `${salt}:${key.toString("hex")}`);
    if (!result.changes) return "That email already has an account. Sign in instead.";
    id = Number(result.lastInsertRowid);
  } else {
    if (!timingSafeEqual(key, Buffer.from(hash, "hex")) || !account) return "Check your email and password and try again.";
    id = account.id;
  }

  const token = randomBytes(32).toString("hex");
  db().prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
  db().prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(tokenHash(token), id, Date.now() + sessionAge * 1000);
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    maxAge: sessionAge, path: "/",
  });
  return "";
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token = ?").run(tokenHash(token));
  jar.delete(sessionCookie);
}

export function readDraft(account: number) {
  const row = db().prepare("SELECT draft, published FROM panes WHERE account = ?").get(account);
  return row ? {
    draft: JSON.parse(String(row.draft)) as Pane,
    published: row.published ? JSON.parse(String(row.published)) as Pane : null,
  } : null;
}

export function localId(account: string | number) {
  if (typeof account === "number") return account;
  const subject = `supabase:${account}`;
  db().prepare("INSERT OR IGNORE INTO accounts (email, password) VALUES (?, '')").run(subject);
  return Number(db().prepare("SELECT id FROM accounts WHERE email = ?").get(subject)?.id);
}

export function savePane(account: number, pane: Pane, publish: boolean, previousSlug = pane.slug) {
  const data = JSON.stringify(pane);
  const publicData = publish ? JSON.stringify(visiblePane(pane)) : null;
  const publishedAt = publish && pane.settings?.visibility !== "private" ? Date.now() : null;
  if (previousSlug !== pane.slug) {
    const database = db();
    database.exec("BEGIN IMMEDIATE");
    try {
      database.exec("PRAGMA defer_foreign_keys = ON");
      const updated = database.prepare(`
        UPDATE panes SET slug = ?, draft = ?, published = ?,
          first_published_at = CASE WHEN published IS NULL THEN ? ELSE first_published_at END
        WHERE account = ? AND slug = ? AND NOT EXISTS (SELECT 1 FROM panes WHERE slug = ?)
      `).run(pane.slug, data, publicData, publishedAt, account, previousSlug, pane.slug);
      if (Number(updated.changes)) database.prepare("UPDATE pane_metrics SET slug = ? WHERE slug = ?").run(pane.slug, previousSlug);
      database.exec("COMMIT");
      return Number(updated.changes) > 0;
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }
  const result = db().prepare(`
    INSERT INTO panes (account, slug, draft, published, first_published_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(account) DO UPDATE SET draft = excluded.draft, published = COALESCE(excluded.published, panes.published),
      first_published_at = CASE WHEN panes.published IS NULL OR json_extract(panes.published, '$.settings.visibility') = 'private'
        THEN COALESCE(panes.first_published_at, excluded.first_published_at) ELSE panes.first_published_at END
    WHERE panes.slug = excluded.slug
    ON CONFLICT(slug) DO NOTHING
  `).run(account, pane.slug, data, publicData, publishedAt);
  return Number(result.changes) > 0;
}

export function readPublic(slug: string) {
  const row = db().prepare("SELECT published FROM panes WHERE slug = ?").get(slug);
  return row?.published ? JSON.parse(String(row.published)) as Pane : null;
}

export function listPublicPanes(limit: number) {
  return db().prepare(`
    SELECT published FROM panes
    WHERE published IS NOT NULL
      AND coalesce(json_extract(published, '$.settings.visibility'), 'public') = 'public'
    ORDER BY first_published_at ASC NULLS FIRST, account ASC
    LIMIT ?
  `).all(limit).map((row) => JSON.parse(String(row.published)) as Pane);
}

export function recordMetric(slug: string, event: "view" | "session" | "click") {
  const day = new Date().toISOString().slice(0, 10);
  db().prepare(`
    INSERT INTO pane_metrics (slug, day, views, clicks, sessions)
    SELECT slug, ?, ?, ?, ? FROM panes WHERE slug = ? AND published IS NOT NULL
      AND coalesce(json_extract(published, '$.settings.visibility'), 'public') <> 'private'
    ON CONFLICT(slug, day) DO UPDATE SET views = views + excluded.views,
      clicks = clicks + excluded.clicks, sessions = sessions + excluded.sessions
  `).run(day, Number(event !== "click"), Number(event === "click"), Number(event === "session"), slug);
}

export function readMetrics(account: number) {
  const row = db().prepare(`
    SELECT coalesce(sum(views), 0) as views, coalesce(sum(clicks), 0) as clicks,
      coalesce(sum(sessions), 0) as sessions FROM pane_metrics
    JOIN panes USING(slug) WHERE account = ? AND day >= date('now', '-29 days')
  `).get(account);
  return {
    views: Number(row?.views ?? 0),
    clicks: Number(row?.clicks ?? 0),
    sessions: Number(row?.sessions ?? 0),
  };
}
