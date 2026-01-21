const express = require("express");
const bodyParser = require("body-parser");
const blockchainRoutes = require("./routes/blockchain.routes");

const app = express();
app.use(bodyParser.json());

app.use("/api/blockchain", blockchainRoutes);

module.exports = app;
