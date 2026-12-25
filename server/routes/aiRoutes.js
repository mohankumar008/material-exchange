const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const auth = require("../middleware/auth");
const upload = require("../middleware/upload");
const { suggestCategory } = require("../controllers/aiController");

// Each user gets 20 suggestions per hour
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.userId,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Suggestion limit reached. Please try again later." },
});

router.post(
  "/suggest-category",
  auth,
  limiter,
  upload.single("image"),
  suggestCategory,
);

module.exports = router;
