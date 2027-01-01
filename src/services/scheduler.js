import cron from "node-cron";
import { Monitor } from "../models/Monitor.js";
import { runCheck } from "./monitoringService.js";

export function startMonitoringScheduler() {
  console.log("Monitoring scheduler started.");

  cron.schedule("*/5 * * * *", async () => {
    console.log("Starting scheduled website checks...");

    try {
      const monitors = await Monitor.find({ isActive: true }).lean();

      for (const monitor of monitors) {
        try {
          const result = await runCheck(monitor.url);

          console.log(
            `Scheduled check: ${monitor.url} - ${result.status}`,
          );
        } catch (error) {
          console.error(
            `Scheduled check failed for ${monitor.url}:`,
            error.message,
          );
        }
      }

      console.log("Scheduled website checks completed.");
    } catch (error) {
      console.error("Scheduler error:", error.message);
    }
  });
}