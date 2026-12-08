import { createHmac, timingSafeEqual } from "crypto";

const SESSION_SECRET = process.env.SESSION_SECRET;
const PYLON_WEBHOOK_SECRET = process.env.PYLON_WEBHOOK_SECRET;
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function sign(payload) {
  const data = JSON.stringify(payload);
  const b64 = Buffer.from(data).toString("base64url");
  const sig = createHmac("sha256", SESSION_SECRET).update(b64).digest("base64url");
  return `${b64}.${sig}`;
}

function verify(token) {
  const [b64, sig] = (token || "").split(".");
  if (!b64 || !sig) return null;
  const expected = createHmac("sha256", SESSION_SECRET).update(b64).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(b64, "base64url").toString());
    if (Date.now() - payload.iat > TOKEN_MAX_AGE_MS) return null;
    return payload;
  } catch {
    return null;
  }
}

export function issueToken(user) {
  if (!SESSION_SECRET) throw new Error("SESSION_SECRET not configured");
  return sign({ uid: user.id, email: user.email, iat: Date.now() });
}

export function requireAuth(req, res) {
  if (!SESSION_SECRET) {
    res.status(500).json({ error: "SESSION_SECRET not configured" });
    return null;
  }
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = verify(token);
  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return session;
}

export function requireWebhookSecret(req, res) {
  if (!PYLON_WEBHOOK_SECRET) {
    res.status(500).json({ error: "PYLON_WEBHOOK_SECRET not configured" });
    return false;
  }
  const provided = req.headers["x-webhook-secret"] || req.query?.secret || "";
  if (provided !== PYLON_WEBHOOK_SECRET) {
    res.status(401).json({ error: "Invalid webhook secret" });
    return false;
  }
  return true;
}
