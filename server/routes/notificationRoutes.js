const router = require("express").Router();
const auth = require("../middleware/auth");
const {
  getMine,
  markAllRead,
} = require("../controllers/notificationController");

router.get("/", auth, getMine);
router.patch("/read-all", auth, markAllRead);

module.exports = router;

