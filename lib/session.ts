import { createHmac, timingSafeEqual } from "node:crypto";

// Server only. The session cookie holds only the address and an expiry, signed with SESSION_SECRET (D-25).

const HOURS = 8;
const mac = (data: string) => createHmac("sha256", process.env.SESSION_SECRET!).update(data).digest("base64url");

export function sessionCookie(address: string) {
  const data = Buffer.from(JSON.stringify({ address, exp: Date.now() + HOURS * 3600_000 })).toString("base64url");
  return `session=${data}.${mac(data)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${HOURS * 3600}`;
}

/** The signed-in address, or undefined when the cookie is missing, forged or expired. */
export function readSession(value: string | undefined) {
  const [data, sig = ""] = (value ?? "").split(".");
  const want = Buffer.from(mac(data ?? ""));
  const got = Buffer.from(sig);
  if (!data || want.length !== got.length || !timingSafeEqual(want, got)) return;
  const { address, exp } = JSON.parse(Buffer.from(data, "base64url").toString());
  return exp > Date.now() ? (address as string) : undefined;
}
