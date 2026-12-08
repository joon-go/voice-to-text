import { listUsers } from "./_pylon.js";
import { requireAuth } from "./_auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const session = requireAuth(req, res);
  if (!session) return;

  try {
    const users = await listUsers();
    const valid = users.some((u) => u.id === session.uid);
    res.status(200).json({ valid });
  } catch (e) {
    res.status(502).json({ error: "Couldn't validate user", detail: e.message });
  }
}
