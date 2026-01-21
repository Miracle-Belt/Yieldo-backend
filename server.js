const express = require("express");
const mongoose = require("mongoose"); // Import Mongoose
const path = require("path");
const indexRoute = require("./routes/index");
const apiRoute = require("./routes/api");
const loggerMiddleware = require("./middleware/logger");
const dbConfig = require("./config/database"); // Import database configuration

const app = express();
const port = process.env.PORT || 3000;

// Connect to MongoDB

mongoose
  .connect(dbConfig.url, {})
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Middleware
app.use(loggerMiddleware);
app.use(express.json()); // Parse JSON request bodies (for API)
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded request bodies
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/", indexRoute);
app.use("/api", apiRoute); // Mount the API routes

// Start the server
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
