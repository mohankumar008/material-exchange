const router = require("express").Router();
const auth = require("../middleware/auth");
const optionalAuth = require("../middleware/optionalAuth");
const upload = require("../middleware/upload");
const c = require("../controllers/listingController");

router.get("/", optionalAuth, c.getListings);
router.get("/mine", auth, c.getMyListings);
router.get("/stats/me", auth, c.getMyStats);
router.get("/:id", c.getListing);
router.post("/", auth, upload.array("images", 5), c.createListing);
router.put("/:id", auth, upload.array("images", 5), c.updateListing);
router.delete("/:id", auth, c.deleteListing);

module.exports = router;
