const Listing = require("../models/Listing");
const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");

const SELLER_FIELDS = "name phone ratingAvg ratingCount";

// Upload a buffer to Cloudinary and return the result
const uploadBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "material-exchange" },
      (err, result) => (err ? reject(err) : resolve(result)),
    );
    stream.end(buffer);
  });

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

    const uploaded = await Promise.all(
      (req.files || []).map((f) => uploadBuffer(f.buffer)),
    );
    const images = uploaded.map((u) => u.secure_url);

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
    const match = { status: { $in: ["available", "requested"] } };
    if (category) match.category = category;
    if (condition) match.condition = condition;

    let listings;

    if (lat && lng) {
      // $geoNear: nearest first, and also returns distanceMeters
      listings = await Listing.aggregate([
        {
          $geoNear: {
            near: { type: "Point", coordinates: [Number(lng), Number(lat)] },
            distanceField: "distanceMeters",
            maxDistance: Number(maxKm || 10) * 1000,
            query: match,
            spherical: true,
          },
        },
        { $limit: 50 },
      ]);
      await Listing.populate(listings, {
        path: "seller",
        select: SELLER_FIELDS,
      });
    } else {
      listings = await Listing.find(match)
        .populate("seller", SELLER_FIELDS)
        .sort("-createdAt")
        .limit(50);
    }

    res.json(listings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate(
      "seller",
      SELLER_FIELDS,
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
