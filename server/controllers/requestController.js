const Request = require("../models/Request");
const Listing = require("../models/Listing");
const notify = require("../utils/notify");

// Buyer: request anuppu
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

    // seller ku: Received tab, antha request
    await notify(
      listing.seller,
      `Pudhu request vandhirukku: "${listing.title}"`,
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

// Buyer: en requests
exports.myRequests = async (req, res) => {
  const requests = await Request.find({ buyer: req.userId })
    .populate("listing", "title images status")
    .populate("seller", "name phone")
    .sort("-createdAt");
  res.json(requests);
};

// Seller: vandha requests
exports.receivedRequests = async (req, res) => {
  const requests = await Request.find({ seller: req.userId })
    .populate("listing", "title images status")
    .populate("buyer", "name phone")
    .sort("-createdAt");
  res.json(requests);
};

// helper: request seller ku sondhamaa nu check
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

    // matha pending requests ellam reject
    const others = await Request.find({
      listing: request.listing,
      _id: { $ne: request._id },
      status: "pending",
    });
    await Request.updateMany(
      { _id: { $in: others.map((o) => o._id) } },
      { status: "rejected" },
    );

    // accept aana buyer ku
    await notify(
      request.buyer,
      `Unga request accept aagiduchu: "${listing.title}"`,
      `/requests?tab=mine&id=${request._id}`,
    );
    // reject aana matha buyers ku
    for (const o of others) {
      await notify(
        o.buyer,
        `Unga request reject aagiduchu: "${listing.title}"`,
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

    // vera pending illana listing marubadiyum available
    const stillPending = await Request.exists({
      listing: request.listing,
      status: "pending",
    });
    if (!stillPending)
      await Listing.findByIdAndUpdate(request.listing, { status: "available" });

    const listing = await Listing.findById(request.listing).select("title");
    await notify(
      request.buyer,
      `Unga request reject aagiduchu: "${listing?.title}"`,
      `/requests?tab=mine&id=${request._id}`,
    );

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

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
    await notify(
      request.buyer,
      `Material picked up nu mark aagiduchu: "${listing.title}"`,
      `/requests?tab=mine&id=${request._id}`,
    );

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markCompleted = async (req, res) => {
  try {
    const request = await getSellerRequest(req, res);
    if (!request) return;
    if (request.status !== "picked_up")
      return res.status(400).json({ message: "Must be picked up first" });

    request.status = "completed";
    await request.save();

    const listing = await Listing.findByIdAndUpdate(
      request.listing,
      { status: "completed" },
      { new: true },
    );
    await notify(
      request.buyer,
      `Exchange complete aagiduchu: "${listing.title}". Rate pannalaam!`,
      `/requests?tab=mine&id=${request._id}`,
    );

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
