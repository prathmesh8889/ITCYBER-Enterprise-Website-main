import { submit } from "../server/submit.mjs";
export default { fetch(request) { return submit(request,request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()); } };
