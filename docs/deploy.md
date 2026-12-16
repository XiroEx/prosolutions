# Deploy the Pro Solutions form fix later

This change has not been deployed. All verification uses mocks. Use Node 22.
The recovered baseline is commit de87a83. The two public Firebase browser API
key values in `live-hosting/__/firebase/init.*` were blanked to comply with the
no-API-keys requirement. Every other recovered file matches the download.
The app does not load those initialization files. The minified bundle stays
identical in `live-hosting/` and `hosting/`.

1. Create a Cloudflare Turnstile widget for prosolutionlogistics.com,
   www.prosolutionlogistics.com, prosolutionlogistics.web.app and
   prosolutionlogistics.firebaseapp.com. Add localhost for local widget testing
   if needed. Put its public site key in `hosting/index.html` at
   `window.PSL_TURNSTILE_SITE_KEY`. Set `TURNSTILE_SECRET` in the local functions
   env file. Configure both together: a secret without a working widget rejects
   every inquiry. Without the secret, requests log `turnstile_unconfigured`
   and skip verification. The widget uses the `inquiry` action.
2. Set `CONTACT_ALLOWED_RECIPIENTS` to the comma-separated recipients:
   `info@prosolutionlogistics.com,bri.burkley21@gmail.com,george@redbtn.io`.
   These are also the defaults. Bri Nicole's fixed CC remains
   `george8794@gmail.com`. Other CC targets are refused. Changing the allowlist
   does not add new aliases or CC permissions.
3. Keep the existing real `.env` only in the deployment checkout's `functions/`
   folder, never in Git. Existing SMTP keys are `PRO_SOLUTIONS_USER`,
   `PRO_SOLUTIONS_PASS`, `EMAIL_USER`, `EMAIL_PASS`, and optionally `EMAIL_ALIAS`.
   Pro Solutions alias credentials must be present; missing alias credentials
   now fail instead of sending under the default account. Preserve other
   existing keys, including the Discord keys, for unchanged exports.
4. Set `SENDMAIL_MODE=template` (the default), or `off` for a 410 response from
   the compatibility auto-reply endpoint. Old cached pages need template mode
   to complete their original two-call flow. Legacy mail never uses caller
   subject, message or HTML, and no longer requires those fields.
5. Ensure the functions runtime identity can read and write the Firestore
   `formRateLimits` collection in the existing default database. No client
   access is needed. Expired windows reset on access. Optionally configure
   Firestore TTL on `expiresAt` to clean up old documents. Limits are five
   requests per IP per hour and one auto-reply per email per 24 hours, shared
   between inquiry and sendmail. Contact shares the IP quota. Firestore
   transactions reserve quotas before any mail. Failed sends retain the quota
   to prevent retries from flooding recipients.
6. Run the following locally before deployment. The browser test runs its own
   static server and closes it in the same foreground process; it blocks all
   external network requests and mocks Turnstile and mail endpoints.

   ```sh
   npm ci --prefix functions
   npm run lint --prefix functions
   npm test --prefix functions
   npm run build --prefix functions
   npm exec --prefix functions -- playwright install chromium
   npm run test:hosting --prefix functions
   ```

   For an existing Chromium installation, set `PSL_CHROMIUM_PATH` to its
   executable for the browser test. No Firebase or Google credentials are
   needed for these checks.

7. From the deployment checkout with the real env locally, deploy exactly:

   ```sh
   firebase deploy --only functions:proSolutionsInquiry,functions:sendmail,functions:contact
   firebase deploy --only hosting:prosolutionlogistics
   ```

   The existing `.firebaserc` selects georgeanthonycrm. The functions source
   uses the default codebase to keep existing function ownership. Do not deploy
   the whole functions codebase: getNewsSummary and quote are preserved but
   outside this fix. Deploy functions first, then hosting. No commands in this
   step have been run by this lane.

8. Check the deployed quote form after waiting at least three seconds: a real
   inquiry should reach info@ with one auto-reply to a mailbox you control.
   Use a fresh mailbox or wait 24 hours between auto-reply checks. Check the
   contact page too. Verify honeypot, random-string name and fast submissions
   return generic errors and log `form_rejected` with reason, hashed IP, name
   and email domain. Verify Turnstile failure blocks mail.
9. With controlled recipients, confirm custom HTML/subject supplied to sendmail
   produces only the fixed template. Confirm a stranger address in contact's
   `send` is refused without sending mail. Verify Bri Nicole and redbtn.io forms
   still deliver, including Bri Nicole's CC. Check function logs for
   `form_rate_limit_memory_fallback`: it means Firestore is unavailable and
   quotas apply only within a warm process, so cold starts and multiple
   instances weaken the limits. Fix Firestore access before relying on global
   quotas. The IP comes from the platform request IP; verify it distinguishes
   real clients after deployment. Shared office IPs may hit the five-per-hour
   limit. Name heuristics can reject unusual legitimate spellings.

The standalone sendmail endpoint still accepts template requests without
Turnstile for cached-page compatibility. Set its mode to off once cached-page
support is no longer needed. Honeypot and timestamps are friction, not identity
proof. Configure Turnstile for the stronger bot check.

No live deliveries, IAM access, Firestore transaction behavior on the deployed
service, hostname configuration, or production IP forwarding were tested here.
Do not merge this PR as part of the deployment check.
