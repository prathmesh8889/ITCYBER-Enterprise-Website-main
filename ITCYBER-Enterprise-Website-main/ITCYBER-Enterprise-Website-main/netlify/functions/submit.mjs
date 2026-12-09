import { submit } from "../../server/submit.mjs";
export default (req,context)=>submit(req,context?.ip);
export const config={path:"/api/submit"};
