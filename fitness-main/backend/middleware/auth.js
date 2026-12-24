import jwt from "jsonwebtoken";
import User from "../models/User.js";

const DEV_SECRET = "fittrack-dev-only-secret";

function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set in production.");
  }
  return DEV_SECRET;
}

export function signToken(user) {
  return jwt.sign({ sub: String(user._id) }, jwtSecret(), { expiresIn: "30d" });
}

// Verifies the bearer token and attaches the full user document to req.user.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Please sign in to continue." });

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret());
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }

  const user = await User.findById(payload.sub);
  if (!user) return res.status(401).json({ error: "Account not found. Please sign in again." });

  req.user = user;
  next();
}
