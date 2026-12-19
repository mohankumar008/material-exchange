const router = require("express").Router();
const auth = require("../middleware/auth");
const c = require("../controllers/requestController");

router.post("/", auth, c.createRequest);
router.get("/mine", auth, c.myRequests);
router.get("/received", auth, c.receivedRequests);
router.patch("/:id/accept", auth, c.acceptRequest);
router.patch("/:id/reject", auth, c.rejectRequest);
router.patch("/:id/pickup", auth, c.markPickedUp);
router.patch("/:id/complete", auth, c.markCompleted);

module.exports = router;
