import express from "express";
import { Check } from "../models/Check.js";
import { runCheck } from "../services/monitoringService.js";

const router = express.Router();

// Run a check and save its result
router.post("/", async (req, res, next) => {
  try {
    const { url } = req.body;

    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({
        message: "A valid URL is required",
      });
    }

    const result = await runCheck(url.trim());

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// Get monitoring history
router.get("/:url", async (req, res, next) => {
  try {
    const url = decodeURIComponent(req.params.url);

    const limit = Math.min(
      Math.max(Number.parseInt(req.query.limit, 10) || 10, 1),
      100,
    );

    const checks = await Check.find({ url })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const upCount = checks.filter(
      (check) => check.status === "up",
    ).length;

    const uptimePercent = checks.length
      ? Number(((upCount / checks.length) * 100).toFixed(2))
      : 0;

    res.json({
      url,
      totalChecks: checks.length,
      uptimePercent,
      checks,
    });
  } catch (error) {
    next(error);
  }
});

export default router;