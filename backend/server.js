import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const port = Number(process.env.API_PORT || 5174);

// Connect first so a bad connection string fails loudly at startup.
connectDB()
  .then(() => {
    app.listen(port, () => console.log(`FitTrack API ready at http://localhost:${port} (MongoDB connected)`));
  })
  .catch(error => {
    console.error("MongoDB connection failed:", error.message);
    console.error("Check MONGODB_URI in .env and that your IP is allowed in MongoDB Atlas (Network Access).");
    process.exit(1);
  });
