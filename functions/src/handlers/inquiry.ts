import {onRequest} from "firebase-functions/https";
import {INFO, allowedOrigin, basic, reject, reserve, turnstile,
  validEmail, validName} from "../utils/formGuard";
import {autoReply} from "../utils/autoReply";
import {sendEmailMessage} from "../utils/messaging";

export const proSolutionsInquiry = onRequest(async (req, res) => {
  const origin = req.get("origin");
  if (origin && !allowedOrigin(origin)) {
    reject(req, res, "origin", 403);
    return;
  }
  if (origin) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.set("Access-Control-Allow-Methods", "POST");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    res.status(204).send("");
    return;
  }
  if (!basic(req, res)) return;
  const data = req.body;
  if (data.website !== "") {
    reject(req, res, "honeypot");
    return;
  }
  const age = Date.now() - data.openedAt;
  if (typeof data.openedAt !== "number" || !Number.isFinite(age) ||
    age < 3000 || age > 86400000) {
    reject(req, res, "timing");
    return;
  }
  if (!await turnstile(req)) {
    reject(req, res, "turnstile");
    return;
  }
  const limits: Record<string, number> = {name: 100, email: 254, company: 160,
    phone: 40, service: 100, origin: 200, destination: 200, timeframe: 160,
    message: 4000};
  // Reject non-printing controls while keeping message newlines and tabs.
  // eslint-disable-next-line no-control-regex
  const controls = /[\u0000-\u0008\u000b-\u001f\u007f]/;
  if (Object.entries(limits).some(([key, limit]) =>
    typeof data[key] !== "string" || data[key].length > limit ||
    controls.test(data[key]) ||
    // No header controls; message can contain line breaks.
    (key !== "message" && /[\r\n]/.test(data[key]))) ||
    (data.kind !== "quote" && data.kind !== "contact") ||
    !validName(data.name) || !validEmail(data.email) || !data.message.trim()) {
    reject(req, res, "fields");
    return;
  }
  if (!await reserve(req.ip || "unknown", data.email)) {
    reject(req, res, "rate_limit", 429);
    return;
  }
  const message = data.kind === "quote" ?
    `Company: ${data.company}\nPhone: ${data.phone}\nService Needed: ${data.service}\nOrigin: ${data.origin}\nDestination: ${data.destination}\nTimeframe: ${data.timeframe}\n\nAdditional Details:\n${data.message}` : data.message;
  try {
    await sendEmailMessage(INFO,
      `Pro Solutions inquiry from ${data.name} (${data.email})`,
      `Client interested in: ${data.service || "General Inquiry"}\n\n${message}`,
      undefined, INFO);
    await sendEmailMessage(data.email,
      data.kind === "quote" ?
        "Thank you for your quote request - Pro Solutions Logistics" :
        "Thank you for contacting Pro Solutions Logistics",
      "Thank you for contacting Pro Solutions Logistics.", undefined, INFO,
      autoReply(data.name, data.service, message));
    res.status(200).json({ok: true});
  } catch {
    reject(req, res, "mail_failed", 500);
  }
});
