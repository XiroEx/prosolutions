/* eslint-disable valid-jsdoc */
import {createHash} from "crypto";
import {getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {Request, Response} from "express";

export const INFO = "info@prosolutionlogistics.com";
export const HOSTS = ["prosolutionlogistics.com", "www.prosolutionlogistics.com",
  "prosolutionlogistics.web.app", "prosolutionlogistics.firebaseapp.com",
  "localhost"];
export const hash = (value: string): string =>
  createHash("sha256").update(value).digest("hex");
export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ({"&": "&amp;", "<": "&lt;",
    ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[char] || char));

/** Validate a single mailbox, never an address list. */
export function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 &&
    value.split("@")[0].length <= 64 && !value.includes("..") &&
    !value.startsWith(".") &&
    // eslint-disable-next-line max-len
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/.test(value);
}

// A heuristic, not an identity check. Unicode names and common punctuation work.
/** Reject random casing, digits and long consonant runs. */
export function validName(value: unknown): value is string {
  return typeof value === "string" && value.length >= 2 &&
    value.length <= 100 &&
    /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(value) &&
    value.split(/[ '\u2019-]/).every((part) =>
      !/[a-z][A-Z]/.test(part) && !/[bcdfghjklmnpqrstvwxz]{6}/i.test(part));
}

/** Log every rejection without storing the full IP or email. */
export function reject(req: Request, res: Response,
  reason: string, status = 400): void {
  const body = req.body || {};
  logger.warn("form_rejected", {reason, ipHash: hash(req.ip || "unknown"),
    name: typeof body.name === "string" ? body.name.slice(0, 100) : "",
    emailDomain: typeof body.email === "string" ?
      body.email.split("@").pop()?.slice(0, 254) : ""});
  res.status(status).json({ok: false});
}

/** Check payload size, method and JSON shape before mail guards. */
export function basic(req: Request, res: Response): boolean {
  if (((req as Request & {rawBody?: Buffer}).rawBody?.length || 0) > 16384 ||
    Buffer.byteLength(JSON.stringify(req.body ?? {})) > 16384) {
    reject(req, res, "size", 413);
    return false;
  }
  if (req.method !== "POST") {
    reject(req, res, "method", 405);
    return false;
  }
  if (!req.is("application/json") || !req.body ||
    typeof req.body !== "object" || Array.isArray(req.body)) {
    reject(req, res, "json");
    return false;
  }
  return true;
}

/** Allow only production hosts and local development origins. */
export function allowedOrigin(origin: string): boolean {
  return HOSTS.slice(0, 4).some((host) => origin === `https://${host}`) ||
    /^https?:\/\/localhost(?::\d{1,5})?$/.test(origin);
}

type Entry = {count: number; until: number};
const memory = new Map<string, Entry>();
// Both inquiry and legacy mail share these keys across function instances.
/** Reserve shared IP and recipient quotas before sending any mail. */
export async function reserve(ip: string, email?: string): Promise<boolean> {
  const now = Date.now();
  for (const [key, entry] of memory) {
    if (entry.until <= now) memory.delete(key);
  }
  const keys = [{id: `ip-${hash(ip)}`, limit: 5, duration: 3600000}];
  if (email) {
    keys.push({id: `email-${hash(email.toLowerCase())}`,
      limit: 1, duration: 86400000});
  }
  const decide = (entries: (Entry | undefined)[]): Entry[] | null => {
    if (entries.some((entry, i) => entry && entry.until > now &&
      entry.count >= keys[i].limit)) return null;
    return entries.map((entry, i) => entry && entry.until > now ?
      {...entry, count: entry.count + 1} :
      {count: 1, until: now + keys[i].duration});
  };
  try {
    const db = getFirestore();
    return await db.runTransaction(async (tx) => {
      const refs = keys.map((key) => db.collection("formRateLimits").doc(key.id));
      const docs = await tx.getAll(...refs);
      const next = decide(docs.map((doc) => doc.data() as Entry | undefined));
      if (!next) return false;
      refs.forEach((ref, i) => tx.set(ref, {...next[i],
        expiresAt: new Date(next[i].until)}));
      // Mirror only after commit below.
      return true;
    }).then((ok) => {
      if (ok) {
        const next = decide(keys.map((key) => memory.get(key.id)));
        next?.forEach((entry, i) => memory.set(keys[i].id, entry));
      }
      return ok;
    });
  } catch {
    logger.warn("form_rate_limit_memory_fallback", {
      reason: "firestore_unavailable", ipHash: hash(ip)});
    for (const [key, entry] of memory) {
      if (entry.until <= now) memory.delete(key);
    }
    if (memory.size >= 20000) return false;
    const next = decide(keys.map((key) => memory.get(key.id)));
    if (!next) return false;
    next.forEach((entry, i) => memory.set(keys[i].id, entry));
    return true;
  }
}

/** Verify the token server side when the secret is configured. */
export async function turnstile(req: Request): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) {
    logger.warn("turnstile_unconfigured", {reason: "secret_unset"});
    return true;
  }
  const token = req.body.turnstileToken;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST", signal: AbortSignal.timeout(10000),
        body: new URLSearchParams({secret, response: token,
          remoteip: req.ip || ""}),
      });
    const result = await response.json() as {
      success?: boolean; hostname?: string; action?: string;
    };
    return response.ok && result.success === true &&
      HOSTS.includes(result.hostname || "") && result.action === "inquiry";
  } catch {
    return false;
  }
}
