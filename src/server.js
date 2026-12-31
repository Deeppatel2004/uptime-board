import "dotenv/config";
import express from "express";
import { connectDB } from "./config/db.js";
import monitoringRoutes from "./routes/monitoringRoutes.js";

const app = express();

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/monitoring", monitoringRoutes);

const PORT = process.env.PORT || 5000;

await connectDB();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});