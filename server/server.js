require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();
app.set("trust proxy", 1);

// Allowed frontends: localhost, anything in CLIENT_URL (comma separated),
// and this project's Vercel addresses
const allowedOrigins = [
  "http://localhost:5173",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean),
];

app.use(
  cors({
    origin: (origin, cb) => {
      // Requests without an Origin header (health checks, curl) are allowed
      if (!origin) return cb(null, true);
      const ok =
        allowedOrigins.includes(origin) ||
        /^https:\/\/material-exchange(-[a-z0-9-]+)?\.vercel\.app$/.test(origin);
      cb(null, ok);
    },
  }),
);
app.use(express.json());

app.get("/", (req, res) => res.send("Material Exchange API is running"));
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/uploads", express.static("uploads"));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/listings", require("./routes/listingRoutes"));
app.use("/api/requests", require("./routes/requestRoutes"));
app.use("/api/ratings", require("./routes/ratingRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/history", require("./routes/historyRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));

connectDB()
  .then(() => {
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  });
