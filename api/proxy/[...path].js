import { Buffer } from "node:buffer";
import process from "node:process";

const MAX_REQUEST_BYTES = 4 * 1024 * 1024;

const isAllowedRoute = (method, segments) => {
  const route = segments.join("/");

  if (method === "GET") {
    return (
      route === "getClass" ||
      route === "getExamName" ||
      route === "getResult" ||
      /^getCourse\/[^/]+$/.test(route) ||
      /^students\/admission\/[^/]+$/.test(route) ||
      /^student\/getExamFee\/[^/]+(?:\/[^/]+)?$/.test(route) ||
      /^getStudent\/fee\/[^/]+(?:\/[^/]+)?$/.test(route) ||
      /^getExamResult\/[^/]+$/.test(route)
    );
  }

  return (
    method === "POST" &&
    ["students/admission", "students/fee", "student/examFee"].includes(route)
  );
};

const readRequestBody = async (request, response) => {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_REQUEST_BYTES) {
      response.status(413).json({ message: "Request body is too large." });
      return null;
    }
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
};

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(request, response) {
  const incomingUrl = new URL(request.url, "http://localhost");
  const rawPath = request.query.path;
  let segments;

  if (Array.isArray(rawPath)) {
    segments = rawPath;
  } else if (typeof rawPath === "string") {
    segments = [rawPath];
  } else {
    const pathPrefix = "/api/proxy/";
    const encodedPath = incomingUrl.pathname.startsWith(pathPrefix)
      ? incomingUrl.pathname.slice(pathPrefix.length)
      : "";

    try {
      segments = encodedPath
        ? encodedPath.split("/").map((segment) => decodeURIComponent(segment))
        : [];
    } catch {
      response.status(400).json({ message: "Invalid API route encoding." });
      return;
    }
  }

  if (
    segments.length === 0 ||
    segments.some(
      (segment) =>
        typeof segment !== "string" ||
        segment.length === 0 ||
        segment.length > 100 ||
        segment === "." ||
        segment === ".." ||
        segment.includes("/") ||
        segment.includes("\\") ||
        [...segment].some((character) => {
          const code = character.charCodeAt(0);
          return code <= 31 || code === 127;
        })
    ) ||
    !isAllowedRoute(request.method, segments)
  ) {
    response.status(404).json({ message: "API route not found." });
    return;
  }

  const backendBaseUrl = process.env.LARAVEL_API_BASE_URL?.replace(/\/+$/, "");
  const apiKey = process.env.LARAVEL_API_KEY;

  if (!backendBaseUrl || !apiKey) {
    response.status(500).json({
      message: "The server-side Laravel API configuration is missing.",
    });
    return;
  }

  let requestBody;
  if (request.method === "POST") {
    requestBody = await readRequestBody(request, response);
    if (requestBody === null) {
      return;
    }
  }

  const upstreamUrl = new URL(
    `${backendBaseUrl}/${segments.map(encodeURIComponent).join("/")}`
  );
  upstreamUrl.search = incomingUrl.search;

  try {
    const upstreamResponse = await fetch(upstreamUrl, {
      method: request.method,
      headers: {
        Accept: request.headers.accept || "application/json",
        "X-API-KEY": apiKey,
        ...(request.headers["content-type"]
          ? { "Content-Type": request.headers["content-type"] }
          : {}),
      },
      ...(request.method === "POST" ? { body: requestBody } : {}),
    });
    const responseBody = Buffer.from(await upstreamResponse.arrayBuffer());

    response.status(upstreamResponse.status);
    response.setHeader(
      "Content-Type",
      upstreamResponse.headers.get("content-type") || "application/json"
    );
    response.setHeader("Cache-Control", "no-store");
    response.send(responseBody);
  } catch (error) {
    console.error("Laravel API proxy request failed.", error);
    response.status(502).json({ message: "Could not reach the Laravel API." });
  }
}
