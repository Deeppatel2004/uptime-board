import express from "express";
import { Check } from "../models/Check.js";
import { runCheck } from "../services/monitoringService.js";
import { Monitor } from "../models/Monitor.js";

const router = express.Router();

// Add a website for automatic monitoring
router.post("/sites", async (req, res, next) => {
  try {
    const { url } = req.body;

    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({
        message: "A valid URL is required",
      });
    }

    const normalizedUrl = url.trim();

    let parsedUrl;

    try {
      parsedUrl = new URL(normalizedUrl);
    } catch {
      return res.status(400).json({
        message: "Invalid URL",
      });
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return res.status(400).json({
        message: "Only HTTP and HTTPS URLs are allowed",
      });
    }

    const monitor = await Monitor.create({
      url: normalizedUrl,
    });

    res.status(201).json(monitor);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This website is already being monitored",
      });
    }

    next(error);
  }
});

// Get all monitored websites
router.get("/sites", async (req, res, next) => {
  try {
    const monitors = await Monitor.find()
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      total: monitors.length,
      monitors,
    });
  } catch (error) {
    next(error);
  }
});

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
      : null;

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