import { listUsers } from "./_pylon.js";
import { requireAuth } from "./_auth.js";

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  try {
    res.status(200).json({ users: await listUsers() });
  } catch (err) {
    res.status(502).json({ error: "Couldn't load users.", detail: String(err.message || err) });
  }
}
