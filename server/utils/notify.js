const Notification = require("../models/Notification");

// A notification failure must never break the main flow
module.exports = async (user, message, link = "/requests") => {
  try {
    await Notification.create({ user, message, link });
  } catch (err) {
    console.error("Notify failed:", err.message);
  }
};
