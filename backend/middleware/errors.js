export function notFound(_req, res) {
  res.status(404).json({ error: "This API route does not exist." });
}

// Converts thrown errors into consistent JSON responses.
export function errorHandler(error, _req, res, _next) {
  if (error.code === "DATABASE_CONFIG_MISSING") {
    return res.status(503).json({ error: error.message });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "The request body is not valid JSON." });
  }
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors)[0];
    return res.status(400).json({ error: first?.message || "Some fields are invalid." });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: "That value is already in use." });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ error: "One of the values has an invalid format." });
  }
  if (error.status && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error(error);
  const message = /ServerSelection|buffering timed out|ECONNREFUSED|querySrv|MongoServerError|MongoNetworkError/i.test(error.message)
    ? "Could not reach the database. Check MONGODB_URI and that your IP is allowed in MongoDB Atlas."
    : "The server could not complete the request.";
  res.status(500).json({ error: message });
}
