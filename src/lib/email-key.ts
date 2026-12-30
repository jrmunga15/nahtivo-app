import "server-only";
import { timingSafeEqual } from "node:crypto";
import { fingerprint } from "@/lib/visitor";

const VALID_MS = 60 * 60 * 1000;

type Kind = "password-reset" | "sign-up";

// What an emailed link carries: whose it is, when it was asked for, and
// Supabase's one-time code. Signed, so nobody can try other people's ids.
export type EmailKey = { userId: string; askedAt: number; tokenHash: string };

const sign = (kind: Kind, payload: string) => fingerprint(`${kind}:${payload}`);

export function writeEmailKey(
  kind: Kind,
  { userId, askedAt, tokenHash }: EmailKey,
) {
  const payload = `${userId}.${askedAt}.${tokenHash}`;
  return `${payload}.${sign(kind, payload)}`;
}

export function readEmailKey(kind: Kind, key: unknown): EmailKey | null {
  if (typeof key !== "string") return null;
  const [userId, askedAt, tokenHash, signature, ...rest] = key.split(".");
  if (!signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(kind, `${userId}.${askedAt}.${tokenHash}`));
  const received = Buffer.from(signature);
  return received.length === expected.length &&
    timingSafeEqual(received, expected)
    ? { userId, askedAt: Number(askedAt), tokenHash }
    : null;
}

export const isKeyExpired = ({ askedAt }: EmailKey) =>
  Date.now() - askedAt > VALID_MS;
