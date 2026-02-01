import express from "express";
import cors from "cors";
import cron from "node-cron";
import config from "./config/index.js";
import authRoutes from "./routes/auth.js";
import vaultRoutes from "./routes/vaults.js";
import kolRoutes from "./routes/kol.js";
import depositRoutes from "./routes/deposits.js";
import dashboardRoutes from "./routes/dashboard.js";
import campaignRoutes from "./routes/campaigns.js";
import indexerRoutes from "./routes/indexer.js";
import { runDailySnapshot } from "./services/snapshot.js";
import { syncLagoonVaults } from "./services/lagoonSync.js";
import { generateMonthlyReport } from "./services/monthlyReport.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { validateConfig } from "./utils/configValidator.js";
import {
  indexDeposits,
  indexWithdrawals,
  updatePositions,
} from "./services/indexer.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/v1/auth", authRoutes);
app.use("/v1/vaults", vaultRoutes);
app.use("/v1/kol", kolRoutes);
app.use("/v1", depositRoutes);
app.use("/v1", dashboardRoutes);
app.use("/v1", campaignRoutes);
app.use("/v1/indexer", indexerRoutes);

// Error handler (must be last)
app.use(errorHandler);

// Start server
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`🚀 Yieldo backend server running on port ${PORT}`);
  console.log(`Environment: ${config.nodeEnv}`);

  // Run initial Lagoon sync on startup (non-blocking)
  syncLagoonVaults().catch((err) => {
    // Error already logged in syncLagoonVaults
  });
});

// ============================================
// Indexer Jobs (run concurrently with API)
// ============================================
const configValidation = validateConfig();
if (!configValidation.valid) {
  console.warn("⚠️  Indexer configuration incomplete:");
  configValidation.errors.forEach((err) => console.warn(`   - ${err}`));
  console.warn(
    "   Indexer jobs will be skipped until configuration is complete.",
  );
  console.warn("   API server will continue running normally.\n");
}

console.log("🚀 Starting Yieldo indexer jobs...");

// Index deposits and withdrawals every 30 seconds
// Only start if config is valid, otherwise skip silently
setInterval(async () => {
  if (!configValidation.valid) {
    return; // Skip silently
  }
  try {
    await indexDeposits();
    await indexWithdrawals();
    await updatePositions();
  } catch (error) {
    // Errors are already handled in individual functions
  }
}, 30000);

// Run daily snapshot at 00:00 UTC
cron.schedule(
  "0 0 * * *",
  async () => {
    console.log("Running scheduled daily snapshot...");
    try {
      await runDailySnapshot();
    } catch (error) {
      console.error("Snapshot error:", error);
    }
  },
  {
    timezone: "UTC",
  },
);

// Sync Lagoon vaults every 6 hours
cron.schedule("0 */6 * * *", async () => {
  console.log("Running Lagoon vault sync...");
  try {
    await syncLagoonVaults();
  } catch (error) {
    console.error("Vault sync error:", error);
  }
});

// Generate monthly report on the 1st of each month at 01:00 UTC
cron.schedule(
  "0 1 1 * *",
  async () => {
    console.log("Generating monthly report...");
    try {
      const lastMonth = new Date();
      lastMonth.setMonth(lastMonth.getMonth() - 1);
      const monthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;
      await generateMonthlyReport(monthStr);
    } catch (error) {
      console.error("Monthly report error:", error);
    }
  },
  {
    timezone: "UTC",
  },
);

if (configValidation.valid) {
  console.log("✅ Indexer jobs started");
  console.log("   - Deposit/withdrawal indexing: every 30 seconds");
  console.log("   - Daily snapshot: 00:00 UTC");
  console.log("   - Lagoon vault sync: every 6 hours");
  console.log("   - Monthly report: 1st of month at 01:00 UTC");
} else {
  console.log(
    "⚠️  Indexer jobs configured but will skip until config is complete",
  );
  console.log("   - Configure RPC_URL and ROUTER_ADDRESS in .env");
}
