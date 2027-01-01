
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { Agent, fetch } from "undici";

const MAX_REDIRECTS = 5;

function isPublicIp(address) {
  try {
    const parsed = ipaddr.process(address);
    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

async function resolvePublicAddress(hostname) {
  const normalizedHost = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    normalizedHost === "localhost" ||
    normalizedHost.endsWith(".localhost") ||
    normalizedHost.endsWith(".local")
  ) {
    throw new Error("Private or local destinations are not allowed");
  }

  let addresses;

  if (ipaddr.isValid(normalizedHost)) {
    addresses = [{ address: normalizedHost }];
  } else {
    addresses = await lookup(normalizedHost, {
      all: true,
      verbatim: true,
    });
  }

  if (!addresses.length || addresses.some(
    ({ address }) => !isPublicIp(address),
  )) {
    throw new Error("Private or non-public IP destinations are not allowed");
  }

  return addresses[0];
}


async function requestPublicUrl(url, signal) {
  const parsedUrl = new URL(url);

  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error("Invalid or unsupported URL");
  }

  const resolved = await resolvePublicAddress(parsedUrl.hostname);

  const family =
    ipaddr.parse(resolved.address).kind() === "ipv6" ? 6 : 4;

  const pinnedLookup = (_hostname, options, callback) => {
    if (options.all) {
      callback(null, [{
        address: resolved.address,
        family,
      }]);
    } else {
      callback(null, resolved.address, family);
    }
  };

  const dispatcher = new Agent({
    connect: {
      lookup: pinnedLookup,
    },
  });

  try {
    const response = await fetch(parsedUrl, {
      method: "GET",
      signal,
      redirect: "manual",
      dispatcher,
    });

    const result = {
      status: response.status,
      location: response.headers.get("location"),
    };

    await response.body?.cancel();

    return result;
  } finally {
    await dispatcher.close();
  }
}


export async function checkUrl(url, timeoutMs = 5000) {
  const start = performance.now();
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    let currentUrl = url;

    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
      const response = await requestPublicUrl(
        currentUrl,
        controller.signal,
      );

      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.location
      ) {
        if (redirects === MAX_REDIRECTS) {
          throw new Error("Too many redirects");
        }

        const nextUrl = new URL(response.location, currentUrl);
        currentUrl = nextUrl.href;
        continue;
      }

      return {
        status: response.status >= 200 && response.status < 400
          ? "up"
          : "down",
        ms: Math.round(performance.now() - start),
        error: null,
      };
    }

    throw new Error("Too many redirects");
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
