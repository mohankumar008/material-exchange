const Request = require("../models/Request");

const LISTING_FIELDS =
  "title images category quantity unit condition price address";

// Products I sold: completed exchanges where I am the seller
exports.sold = async (req, res) => {
  try {
    const items = await Request.find({
      seller: req.userId,
      status: "completed",
    })
      .populate("listing", LISTING_FIELDS)
      .populate("buyer", "name phone")
      .sort("-updatedAt");
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Products I bought: completed exchanges where I am the buyer
exports.bought = async (req, res) => {
  try {
    const items = await Request.find({ buyer: req.userId, status: "completed" })
      .populate("listing", LISTING_FIELDS)
      .populate("seller", "name phone")
      .sort("-updatedAt");
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
