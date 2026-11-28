// src/lib/client-auth.ts
import crypto from "crypto";
import { cookies } from "next/headers";

export const CLIENT_COOKIE_NAME = "click_client_session";

function getClientSecret() {
  return (
    process.env.CLIENT_AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "click-client-secret-key-2026"
  );
}

export interface ClientSessionPayload {
  customerId: string;
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  exp: number;
}

export function signClientSession(payload: Omit<ClientSessionPayload, "exp">): string {
  const fullPayload: ClientSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getClientSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyClientSession(token: string | undefined | null): ClientSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getClientSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as ClientSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.customerId || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerClientSession(): Promise<ClientSessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(CLIENT_COOKIE_NAME)?.value;
    return verifyClientSession(raw);
  } catch {
    return null;
  }
}
