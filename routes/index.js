// routes/index.js

const express = require("express");
const router = express.Router();

// Define routes here
router.get("/", (req, res) => {
  res.send("Welcome to the index route!"); // Or render a view, send JSON, etc.
});

router.get("/home", (req, res) => {
  res.send("This is the home page!");
});

module.exports = router;
