import { isIP } from "node:net";
import submit from "../netlify/functions/submit.mjs";

// Vercel supplies this header at its edge. Do not trust arbitrary client IP headers.
export default {
  fetch(request) {
    const forwarded = request.headers.get("x-vercel-forwarded-for")?.trim();
    const ip = forwarded && isIP(forwarded) ? forwarded : undefined;
    return submit(request, { ip });
  },
};
