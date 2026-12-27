const Listing = require("../models/Listing");
const Request = require("../models/Request");
const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");

const SELLER_FIELDS = "name phone ratingAvg ratingCount";
const EDITABLE_FIELDS = [
  "title",
  "description",
  "category",
  "quantity",
  "unit",
  "condition",
  "price",
  "address",
];

// Price filter operators. Equal is the default
const PRICE_OPERATORS = { eq: "$eq", gt: "$gt", lt: "$lt" };

// Upload a buffer to Cloudinary and return the result
const uploadBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "material-exchange" },
      (err, result) => (err ? reject(err) : resolve(result)),
    );
    stream.end(buffer);
  });

// "https://res.cloudinary.com/x/image/upload/v123/folder/name.jpg" -> "folder/name"
const publicIdFromUrl = (url) => {
  if (!url.includes("res.cloudinary.com")) return null;
  const m = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  return m ? m[1] : null;
};

// Best effort: a failed cleanup must never break the request
const removeFromCloudinary = async (urls) => {
  await Promise.all(
    urls.map(async (u) => {
      const id = publicIdFromUrl(u);
      if (!id) return;
      try {
        await cloudinary.uploader.destroy(id);
      } catch (err) {
        console.error("Cloudinary delete failed:", err.message);
      }
    }),
  );
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
    const { category, condition, lat, lng, maxKm, q, priceOp, price } =
      req.query;
    const match = { status: { $in: ["available", "requested"] } };

    // Hide the logged-in user's own listings from browsing and the map
    if (req.userId) {
      match.seller = { $ne: new mongoose.Types.ObjectId(req.userId) };
    }

    if (category) match.category = category;
    if (condition) match.condition = condition;

    // Search by title or category only
    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), "i");
      match.$or = [{ title: rx }, { category: rx }];
    }

    // Price filter: only applied when an amount is given.
    // If no operator is chosen, it defaults to "equal to".
    if (price !== undefined && price !== "" && !Number.isNaN(Number(price))) {
      const operator = PRICE_OPERATORS[priceOp] || PRICE_OPERATORS.eq;
      match.price = { [operator]: Number(price) };
    }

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


// Active listings of the logged-in user. Completed ones appear under Sold instead
exports.getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({
      seller: req.userId,
      status: { $ne: "completed" },
    }).sort("-createdAt");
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

exports.updateListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Not found" });
    if (listing.seller.toString() !== req.userId)
      return res.status(403).json({ message: "Not allowed" });
    if (listing.status !== "available")
      return res
        .status(400)
        .json({ message: "Only available listings can be edited" });

    EDITABLE_FIELDS.forEach((f) => {
      if (req.body[f] !== undefined) listing[f] = req.body[f];
    });

    if (req.body.lat && req.body.lng) {
      listing.location = {
        type: "Point",
        coordinates: [Number(req.body.lng), Number(req.body.lat)],
      };
    }

    // Photos: remove the selected ones, then add the new ones
    let remove = req.body.removeImages || [];
    if (typeof remove === "string") remove = [remove];
    const removed = listing.images.filter((u) => remove.includes(u));
    const kept = listing.images.filter((u) => !remove.includes(u));

    const files = req.files || [];
    if (kept.length + files.length > 5)
      return res
        .status(400)
        .json({ message: "A listing can have at most 5 photos" });

    const uploaded = await Promise.all(
      files.map((f) => uploadBuffer(f.buffer)),
    );
    listing.images = [...kept, ...uploaded.map((u) => u.secure_url)];

    await listing.save();
    await removeFromCloudinary(removed);

    res.json(listing);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Not found" });
    if (listing.seller.toString() !== req.userId)
      return res.status(403).json({ message: "Not allowed" });

    if (listing.status === "requested")
      return res.status(400).json({
        message: "This listing has pending requests. Reject them first.",
      });
    if (listing.status !== "available")
      return res.status(400).json({
        message: "Listings in progress or completed cannot be deleted",
      });

    await Request.deleteMany({ listing: listing._id });
    await removeFromCloudinary(listing.images);
    await listing.deleteOne();

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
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
