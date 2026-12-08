import { isResourceId } from "./resource-id";

const publicPaths = new Set(["/events", "/events/", "/events/past", "/events/library", "/events/library/categories"]);

export function isPublicEventRead(path: string, method = "GET") {
  if (!["GET", "HEAD"].includes(method.toUpperCase())) return false;
  const pathname = path.split("?")[0];
  if (publicPaths.has(pathname)) return true;
  return pathname.startsWith("/events/") && isResourceId(pathname.slice("/events/".length));
}
