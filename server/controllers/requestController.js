const Request = require("../models/Request");
const Listing = require("../models/Listing");
const notify = require("../utils/notify");

// Buyer: send a request
exports.createRequest = async (req, res) => {
  try {
    const { listingId, message } = req.body;
    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ message: "Listing not found" });

    if (listing.seller.toString() === req.userId)
      return res
        .status(400)
        .json({ message: "You cannot request your own listing" });

    if (!["available", "requested"].includes(listing.status))
      return res
        .status(400)
        .json({ message: "Listing is no longer available" });

    const request = await Request.create({
      listing: listing._id,
      buyer: req.userId,
      seller: listing.seller,
      message,
    });

    listing.status = "requested";
    await listing.save();

    // Notify the seller: Received tab, this request
    await notify(
      listing.seller,
      `New request received for "${listing.title}"`,
      `/requests?tab=received&id=${request._id}`,
    );

    res.status(201).json(request);
  } catch (err) {
    if (err.code === 11000)
      return res
        .status(400)
        .json({ message: "You already requested this listing" });
    res.status(500).json({ message: err.message });
  }
};

// Buyer: my requests
exports.myRequests = async (req, res) => {
  const requests = await Request.find({ buyer: req.userId })
    .populate("listing", "title images status")
    .populate("seller", "name phone")
    .sort("-createdAt");
  res.json(requests);
};

// Seller: requests received
exports.receivedRequests = async (req, res) => {
  const requests = await Request.find({ seller: req.userId })
    .populate("listing", "title images status")
    .populate("buyer", "name phone")
    .sort("-createdAt");
  res.json(requests);
};

// Helper: make sure the request belongs to the logged-in seller
const getSellerRequest = async (req, res) => {
  const request = await Request.findById(req.params.id);
  if (!request) {
    res.status(404).json({ message: "Request not found" });
    return null;
  }
  if (request.seller.toString() !== req.userId) {
    res.status(403).json({ message: "Not allowed" });
    return null;
  }
  return request;
};

// Helper: make sure the request belongs to the logged-in buyer
const getBuyerRequest = async (req, res) => {
  const request = await Request.findById(req.params.id);
  if (!request) {
    res.status(404).json({ message: "Request not found" });
    return null;
  }
  if (request.buyer.toString() !== req.userId) {
    res.status(403).json({ message: "Not allowed" });
    return null;
  }
  return request;
};

exports.acceptRequest = async (req, res) => {
  try {
    const request = await getSellerRequest(req, res);
    if (!request) return;
    if (request.status !== "pending")
      return res
        .status(400)
        .json({ message: "Only pending requests can be accepted" });

    request.status = "accepted";
    await request.save();

    const listing = await Listing.findByIdAndUpdate(
      request.listing,
      { status: "accepted" },
      { new: true },
    );

    // Reject all other pending requests for this listing
    const others = await Request.find({
      listing: request.listing,
      _id: { $ne: request._id },
      status: "pending",
    });
    await Request.updateMany(
      { _id: { $in: others.map((o) => o._id) } },
      { status: "rejected" },
    );

    // Notify the accepted buyer
    await notify(
      request.buyer,
      `Your request was accepted: "${listing.title}"`,
      `/requests?tab=mine&id=${request._id}`,
    );
    // Notify the other buyers who were rejected
    for (const o of others) {
      await notify(
        o.buyer,
        `Your request was rejected: "${listing.title}"`,
        `/requests?tab=mine&id=${o._id}`,
      );
    }

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.rejectRequest = async (req, res) => {
  try {
    const request = await getSellerRequest(req, res);
    if (!request) return;
    if (request.status !== "pending")
      return res
        .status(400)
        .json({ message: "Only pending requests can be rejected" });

    request.status = "rejected";
    await request.save();

    // If no other pending requests remain, make the listing available again
    const stillPending = await Request.exists({
      listing: request.listing,
      status: "pending",
    });
    if (!stillPending)
      await Listing.findByIdAndUpdate(request.listing, { status: "available" });

    const listing = await Listing.findById(request.listing).select("title");
    await notify(
      request.buyer,
      `Your request was rejected: "${listing?.title}"`,
      `/requests?tab=mine&id=${request._id}`,
    );

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Seller: "I have handed the material over"
exports.markPickedUp = async (req, res) => {
  try {
    const request = await getSellerRequest(req, res);
    if (!request) return;
    if (request.status !== "accepted")
      return res
        .status(400)
        .json({ message: "Request must be accepted first" });

    request.status = "picked_up";
    await request.save();

    const listing = await Listing.findByIdAndUpdate(
      request.listing,
      { status: "picked_up" },
      { new: true },
    );

    // Ask the buyer to confirm receipt
    await notify(
      request.buyer,
      `The seller marked "${listing.title}" as handed over. Please confirm that you received it.`,
      `/requests?tab=mine&id=${request._id}`,
    );

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Buyer: "I have received the material" (completes the exchange)
exports.markCompleted = async (req, res) => {
  try {
    const request = await getBuyerRequest(req, res);
    if (!request) return;
    if (request.status !== "picked_up")
      return res
        .status(400)
        .json({
          message: "The seller must mark the material as handed over first",
        });

    request.status = "completed";
    await request.save();

    const listing = await Listing.findByIdAndUpdate(
      request.listing,
      { status: "completed" },
      { new: true },
    );

    // Tell the seller the exchange is finished
    await notify(
      request.seller,
      `The buyer confirmed receipt: "${listing.title}". Exchange completed. You can rate it now!`,
      `/requests?tab=received&id=${request._id}`,
    );

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
