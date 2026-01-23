import app from "./app";

const PORT = process.env.PORT || 3000;

app.get("/health", (_req, res) => {
  res.send("Yieldo API is running");
});

app.listen(PORT, () => {
  console.log(`API running on :${PORT}`);
});
