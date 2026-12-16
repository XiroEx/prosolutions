import {onRequest} from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import {basic, reject, reserve, validEmail} from "../utils/formGuard";
import {checkEmail} from "../utils/validation";
import {EMAIL_ALIAS_MAP, sendDiscordMessage, sendEmailMessage} from "../utils/messaging";

/**
 * Shared contact form handler with recipient and abuse guards.
 * If "send" property is present and valid, sends an email. Otherwise, sends a Discord message.
 * Supports email aliases - if "alias" property is present, uses corresponding credentials.
 * For each property in the request body, add a line to the message of "[key]: [value]".
 * @param req - The HTTP request object.
 * @param res - The HTTP response object.
 */
export const contact = onRequest({cors: true}, async (req, res) => {
  if (!basic(req, res)) return;
  const {send, message, source, cc, email, name, alias} = req.body;
  const allowed = (process.env.CONTACT_ALLOWED_RECIPIENTS ??
    "info@prosolutionlogistics.com,bri.burkley21@gmail.com,george@redbtn.io")
    .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (("website" in req.body && req.body.website !== "") ||
    Object.entries(req.body).some(([key, value]) =>
      key.length > 100 || typeof value !== "string" ||
      value.length > (key === "message" ? 8000 : 254)) ||
    [send, source, cc, email, name, alias].some((value) =>
      typeof value === "string" && /[\r\n]/.test(value))) {
    reject(req, res, "fields");
    return;
  }
  if (send !== undefined && (!validEmail(send) ||
    !allowed.includes(send.toLowerCase()))) {
    reject(req, res, "recipient");
    return;
  }
  if (alias !== undefined && (!validEmail(alias) ||
    !EMAIL_ALIAS_MAP[alias] || !send ||
    alias.split("@")[1] !== send.split("@")[1])) {
    reject(req, res, "alias");
    return;
  }
  // Preserve the known Bri Nicole CC without opening another recipient path.
  if (cc !== undefined && !(send === "bri.burkley21@gmail.com" &&
    cc === "george8794@gmail.com")) {
    reject(req, res, "cc");
    return;
  }
  if (!await reserve(req.ip || "unknown")) {
    reject(req, res, "rate_limit", 429);
    return;
  }
  if (send && checkEmail(send)) {
    // If "send" property is present and valid, send an email
    const subject =
    (source ? `${source} inquiry` : "Inquiry") +
    (name || email ? ` from${name ? ` ${name}` : ""}${email ? ` (${email})` : ""}` : "");
    try {
      await sendEmailMessage(send, subject, message || "", cc, alias);
      res.status(200).send("Email sent successfully!");
    } catch (error) {
      logger.error("Failed to send email:", error);
      res.status(500).send("Failed to send email.");
    }
    return;
  }
  // Otherwise, send a Discord message as before
  const apiKey = process.env.DISCORD_API_KEY;
  if (!apiKey) {
    res.status(500).send("API key is not set. Please set the environment variable.");
    return;
  }
  const userId = process.env.DISCORD_USER_ID;
  if (!userId) {
    res.status(500).send("User ID is not set. Please set the DISCORD_USER_ID environment variable.");
    return;
  }
  const discordMessage = Object.entries(req.body)
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  try {
    await sendDiscordMessage(apiKey, userId, discordMessage);
    res.status(200).send("Contact request sent successfully!");
  } catch (error) {
    logger.error("Failed to send Discord message:", error);
    res.status(500).send("Failed to send Discord message.");
  }
});
