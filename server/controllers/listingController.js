const Listing = require("../models/Listing");
const mongoose = require("mongoose");

exports.createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      quantity,
      unit,
      condition,
      price,
      address,
      lng,
      lat,
    } = req.body;
    if (!lng || !lat)
      return res.status(400).json({ message: "Location (lng, lat) required" });

    const images = (req.files || []).map((f) => `/uploads/${f.filename}`);

    const listing = await Listing.create({
      seller: req.userId,
      title,
      description,
      category,
      quantity,
      unit,
      condition,
      price: price || 0,
      address,
      images,
      location: { type: "Point", coordinates: [Number(lng), Number(lat)] },
    });
    res.status(201).json(listing);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getListings = async (req, res) => {
  try {
    const { category, condition, lat, lng, maxKm } = req.query;
    const filter = { status: { $in: ["available", "requested"] } };
    if (category) filter.category = category;
    if (condition) filter.condition = condition;

    if (lat && lng) {
      filter.location = {
        $near: {
          $geometry: { type: "Point", coordinates: [Number(lng), Number(lat)] },
          $maxDistance: Number(maxKm || 10) * 1000,
        },
      };
    }

    const listings = await Listing.find(filter)
      .populate("seller", "name phone")
      .limit(50);
    res.json(listings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate(
      "seller",
      "name phone",
    );
    if (!listing) return res.status(404).json({ message: "Not found" });
    res.json(listing);
  } catch (err) {
    res.status(400).json({ message: "Invalid id" });
  }
};
exports.getMyStats = async (req, res) => {
  try {
    const sellerId = new mongoose.Types.ObjectId(req.userId);

    const byStatus = await Listing.aggregate([
      { $match: { seller: sellerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const diverted = await Listing.aggregate([
      { $match: { seller: sellerId, status: "completed" } },
      {
        $group: {
          _id: "$unit",
          total: { $sum: "$quantity" },
          listings: { $sum: 1 },
        },
      },
    ]);

    const totalListings = byStatus.reduce((sum, s) => sum + s.count, 0);

    res.json({ totalListings, byStatus, diverted });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
