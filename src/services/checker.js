
export async function checkUrl(url, timeoutMs = 5000) {
  const start = performance.now();

  try {
    const parsedUrl = new URL(url);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Only HTTP and HTTPS URLs are supported");
    }
  } catch (error) {
    return {
      status: "down",
      ms: Math.round(performance.now() - start),
      error: error.message,
    };
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      redirect: "follow",
    });

    return {
      status: response.status >= 200 && response.status < 400
        ? "up"
        : "down",
      ms: Math.round(performance.now() - start),
      error: null,
    };
  } catch (error) {
    return {
      status: "down",
      ms: Math.round(performance.now() - start),
      error: error.name === "AbortError"
        ? "Request timeout"
        : error.message,
    };
  } finally {
    clearTimeout(timeout);
  }
}
