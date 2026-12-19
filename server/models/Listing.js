const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    category: {
      type: String,
      required: true,
      enum: [
        "tiles",
        "paint",
        "cement",
        "wood",
        "pipes",
        "sand-bricks",
        "electrical",
        "others",
      ],
    },
    quantity: { type: Number, required: true, min: 1 },
    unit: {
      type: String,
      required: true,
      enum: ["pcs", "kg", "bags", "boxes", "litres", "sq.ft"],
    },
    condition: {
      type: String,
      required: true,
      enum: ["new", "like-new", "used"],
    },
    price: { type: Number, default: 0 }, // 0 = free
    images: [String],
    address: { type: String },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    status: {
      type: String,
      enum: ["available", "requested", "accepted", "picked_up", "completed"],
      default: "available",
    },
  },
  { timestamps: true },
);

listingSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Listing", listingSchema);
