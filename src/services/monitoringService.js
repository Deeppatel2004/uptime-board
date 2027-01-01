
import { Check } from "../models/Check.js";
import { checkUrl } from "./checker.js";

export async function runCheck(url) {
  // Read the previous three checks for this URL
  const previousChecks = await Check.find({ url })
    .sort({ createdAt: -1, _id: -1 })
    .limit(3)
    .select("status")
    .lean();

  const result = await checkUrl(url);

  // Save every check, including failures
  const savedCheck = await Check.create({
    url,
    status: result.status,
    ms: result.ms,
    error: result.error,
  });

  // Check whether this result completes a new
  // sequence of exactly three consecutive failures
  const previousTwoWereDown =
    previousChecks.length >= 2 &&
    previousChecks[0].status === "down" &&
    previousChecks[1].status === "down";

  const previousThreeWereDown =
    previousChecks.length >= 3 &&
    previousChecks.every((check) => check.status === "down");

  if (
    result.status === "down" &&
    previousTwoWereDown &&
    !previousThreeWereDown
  ) {
    console.warn(`ALERT: ${url} has been down for 3 consecutive checks.`);
  }

  return savedCheck;
}
