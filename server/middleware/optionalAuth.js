const jwt = require("jsonwebtoken");

// Sets req.userId when a valid token is sent, but never blocks the request
module.exports = (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
      req.userId = decoded.id;
    } catch {
      // Invalid or expired token: treat the request as a guest
    }
  }
  next();
};
