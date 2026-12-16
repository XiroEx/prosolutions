import {onRequest} from "firebase-functions/https";
import {INFO, basic, reject, reserve, validEmail,
  validName} from "../utils/formGuard";
import {autoReply} from "../utils/autoReply";
import {sendEmailMessage} from "../utils/messaging";

// Compatibility endpoint: caller content is never used in outbound mail.
export const sendmail = onRequest({cors: true}, async (req, res) => {
  if (!basic(req, res)) return;
  if ((process.env.SENDMAIL_MODE || "template") !== "template") {
    reject(req, res, "sendmail_off", 410);
    return;
  }
  const {email, name, alias} = req.body;
  if (alias !== INFO || !validEmail(email) ||
    (name !== undefined && !validName(name))) {
    reject(req, res, "fields");
    return;
  }
  if (!await reserve(req.ip || "unknown", email)) {
    reject(req, res, "rate_limit", 429);
    return;
  }
  try {
    await sendEmailMessage(email,
      "Thank you for contacting Pro Solutions Logistics",
      "Thank you for contacting Pro Solutions Logistics.",
      undefined, INFO, autoReply(name));
    res.status(200).json({ok: true});
  } catch {
    reject(req, res, "mail_failed", 500);
  }
});
