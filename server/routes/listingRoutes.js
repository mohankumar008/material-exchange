const router = require("express").Router();
const auth = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  createListing,
  getListings,
  getListing,
} = require("../controllers/listingController");

router.get("/", getListings);
router.get("/:id", getListing);
router.post("/", auth, upload.array("images", 5), createListing);

module.exports = router;
