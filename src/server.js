import express from "express";
import dotenv from "dotenv";
import { db } from "./config/db.js";
import blockchainRoutes from "./routes/blockchain.routes.js";

dotenv.config();

const app = express();
const startServer = async () => {
  app.use(express.json());

  // 🔍 DB CONNECTION TEST
  await db
    .query("SELECT NOW()")
    .then((res) => {
      console.log("✅ PostgreSQL connected at:", res.rows[0].now);
    })
    .catch((err) => {
      console.error("❌ PostgreSQL connection error:", err.message);
    });

  app.use("/api/blockchain", blockchainRoutes);
  app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
  });
};
startServer();
