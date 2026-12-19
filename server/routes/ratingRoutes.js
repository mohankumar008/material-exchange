const router = require("express").Router();
const auth = require("../middleware/auth");
const { createRating, myRatings } = require("../controllers/ratingController");

router.post("/", auth, createRating);
router.get("/mine", auth, myRatings);

module.exports = router;
