import { postFirstResponse, listUsers, validateId } from "./_pylon.js";
import { requireAuth } from "./_auth.js";

function looksOriginal(text) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  return words.length >= 3;
}


export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const session = requireAuth(req, res);
  if (!session) return;
  const { issueId, body, userId, incidentId } = req.body || {};

  if (!issueId) return res.status(400).json({ error: "issueId required" });
  try { validateId(issueId); } catch { return res.status(400).json({ error: "Invalid issueId format" }); }
  if (userId && userId !== session.uid) return res.status(403).json({ error: "userId does not match session" });
  if (!looksOriginal(body)) return res.status(422).json({ error: "First response must be original text you wrote." });

  const actingUserId = session.uid;
  try {
    const users = await listUsers();
    if (!users.some((u) => u.id === actingUserId)) {
      return res.status(403).json({ error: "Invalid user identity" });
    }
  } catch (err) {
    return res.status(502).json({ error: "Couldn't validate user identity" });
  }

  try {
    const message = await postFirstResponse({ issueId, body, userId: actingUserId });
    res.status(200).json({ ok: true, messageId: message.id });
  } catch (err) {
    res.status(502).json({ error: `Couldn't post the response to Pylon: ${err.message || err}` });
  }
}
