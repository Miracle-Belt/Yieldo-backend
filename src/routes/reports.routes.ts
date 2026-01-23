import { Router } from "express";
import { exportDailySnapshotsCsv } from "../services/report.service";

const router = Router();

router.get("/daily-snapshots.csv", async (req, res) => {
  const dateParam = req.query.date;
  if (typeof dateParam !== "string") {
    return res.status(400).json({ error: "Missing date query param" });
  }

  const date = new Date(dateParam);
  if (isNaN(date.getTime())) {
    return res.status(400).json({ error: "Invalid date format" });
  }

  const csv = await exportDailySnapshotsCsv(date);

  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=daily-snapshots.csv",
  );
  res.send(csv);
});

export default router;
