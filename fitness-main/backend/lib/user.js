import { levelFromPoints } from "./stats.js";

// The user shape sent to the browser. Never includes the password hash.
export function publicUser(user) {
  const doc = typeof user.toObject === "function" ? user.toObject() : user;
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    username: doc.username || "",
    heightCm: doc.heightCm ?? null,
    goal: doc.goal || "",
    targetWeight: doc.targetWeight ?? null,
    level: levelFromPoints(doc.points),
    points: doc.points ?? 0,
    streak: doc.streak ?? 0,
    goals: doc.goals,
    preferences: doc.preferences,
    createdAt: doc.createdAt,
  };
}

export function initialsOf(name = "") {
  return name.trim().split(/\s+/).map(part => part[0] ?? "").join("").slice(0, 2).toUpperCase() || "FT";
}
