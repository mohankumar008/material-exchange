const mongoose = require("mongoose");

const ratingSchema = new mongoose.Schema(
  {
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Request",
      required: true,
    },
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
  },
  { timestamps: true },
);

// oru request ku oru aal oru thadava thaan rate pannalaam
ratingSchema.index({ request: 1, from: 1 }, { unique: true });

module.exports = mongoose.model("Rating", ratingSchema);
