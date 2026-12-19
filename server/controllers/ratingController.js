const Rating = require("../models/Rating");
const Request = require("../models/Request");
const User = require("../models/User");
const notify = require("../utils/notify");

exports.createRating = async (req, res) => {
  try {
    const { requestId, stars, comment } = req.body;

    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.status !== "completed")
      return res
        .status(400)
        .json({ message: "You can rate only after the exchange is completed" });

    const isBuyer = request.buyer.toString() === req.userId;
    const isSeller = request.seller.toString() === req.userId;
    if (!isBuyer && !isSeller)
      return res.status(403).json({ message: "Not allowed" });

    const to = isBuyer ? request.seller : request.buyer;

    const rating = await Rating.create({
      request: request._id,
      from: req.userId,
      to,
      stars: Number(stars),
      comment,
    });

    // Recalculate the average and count, then save them on the user
    const agg = await Rating.aggregate([
      { $match: { to } },
      { $group: { _id: "$to", avg: { $avg: "$stars" }, count: { $sum: 1 } } },
    ]);
    await User.findByIdAndUpdate(to, {
      ratingAvg: Math.round(agg[0].avg * 10) / 10,
      ratingCount: agg[0].count,
    });

    // If the rated user is the buyer, link to My Requests; otherwise to Received
    const tab =
      to.toString() === request.buyer.toString() ? "mine" : "received";
    await notify(
      to,
      `You received a ${stars}⭐ rating for your exchange`,
      `/requests?tab=${tab}&id=${request._id}`,
    );

    res.status(201).json(rating);
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ message: "Already rated" });
    res.status(400).json({ message: err.message });
  }
};

// Ratings I have given (used to show "already rated" on the Requests page)
exports.myRatings = async (req, res) => {
  const ratings = await Rating.find({ from: req.userId }).select(
    "request stars",
  );
  res.json(ratings);
};
