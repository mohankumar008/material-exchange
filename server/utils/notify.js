const Notification = require("../models/Notification");

// notification fail aanaalum main flow break aaga koodathu
module.exports = async (user, message, link = "/requests") => {
  try {
    await Notification.create({ user, message, link });
  } catch (err) {
    console.error("Notify failed:", err.message);
  }
};
