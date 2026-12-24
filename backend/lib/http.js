// Small helpers shared by routes: response shaping and input validation.
export function toClient(doc) {
  if (!doc) return doc;
  const { _id, __v, userId, passwordHash, ...rest } = doc;
  return { id: String(_id), ...rest };
}

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function body(req) {
  return req.body ?? {};
}

export function clampNumber(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function cleanString(value, max = 80) {
  return String(value ?? "").trim().slice(0, max);
}
