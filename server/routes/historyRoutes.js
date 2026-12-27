const router = require("express").Router();
const auth = require("../middleware/auth");
const { sold, bought } = require("../controllers/historyController");

router.get("/sold", auth, sold);
router.get("/bought", auth, bought);

module.exports = router;
