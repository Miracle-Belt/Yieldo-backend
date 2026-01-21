// middleware/logger.js

const logger = (req, res, next) => {
  const now = new Date();
  const timestamp = now.toISOString();
  const method = req.method;
  const url = req.url;
  const ip = req.ip; // Or req.socket.remoteAddress for more accurate IP

  console.log(`[${timestamp}] ${method} ${url} from ${ip}`);

  next(); // Call the next middleware in the chain
};

module.exports = logger;
