import { Check } from "../models/Check.js";
import { checkUrl } from "./checker.js";

export async function runCheck(url) {
  const result = await checkUrl(url);

  const savedCheck = await Check.create({
    url,
    status: result.status,
    ms: result.ms,
    error: result.error,
  });

  return savedCheck;
}