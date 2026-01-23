import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes";
import vaultRoutes from "./routes/vaults.routes";
import depositRoutes from "./routes/deposits.routes";
import reportsRoutes from "./routes/reports.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/v1/auth", authRoutes);
app.use("/v1/vaults", vaultRoutes);
app.use("/reports", reportsRoutes);
app.use("/v1/deposit-intents", depositRoutes);

export default app;
