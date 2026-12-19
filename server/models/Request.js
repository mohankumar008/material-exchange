const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: { type: String },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "picked_up", "completed"],
      default: "pending",
    },
  },
  { timestamps: true },
);

// same buyer same listing ku rendu thadava request panna mudiyaadhu
requestSchema.index({ listing: 1, buyer: 1 }, { unique: true });

module.exports = mongoose.model("Request", requestSchema);
