const Notification = require("../models/Notification");

// Unread notifications only
exports.getMine = async (req, res) => {
  const items = await Notification.find({ user: req.userId, read: false })
    .sort("-createdAt")
    .limit(20);
  const unread = await Notification.countDocuments({
    user: req.userId,
    read: false,
  });
  res.json({ items, unread });
};

exports.markAllRead = async (req, res) => {
  await Notification.updateMany(
    { user: req.userId, read: false },
    { read: true },
  );
  res.json({ ok: true });
};
