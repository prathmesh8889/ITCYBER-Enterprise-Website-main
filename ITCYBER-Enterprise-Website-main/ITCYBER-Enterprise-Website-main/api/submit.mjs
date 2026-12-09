import { isIP } from "node:net";
import { submit } from "../server/submit.mjs";
export default { fetch(request) {
  const forwarded = (request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-forwarded-for"))?.trim();
  const ip = forwarded && isIP(forwarded) ? forwarded : undefined;
  return submit(request, ip);
} };
