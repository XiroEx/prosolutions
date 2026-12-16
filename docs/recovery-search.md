# Pro Solutions recovery search — 2026-12-16

NOT FOUND: this search has not recovered the live quote form or the implementations of both deployed mail functions. This records the Step 2b outcome, not a runtime spam fix. Production behavior has not changed.

## Scope and boundaries

The supplied brief establishes the live form and its endpoints. No live website, bundles, function endpoints, Firebase APIs, saved Firebase/gcloud credentials, or mailbox were accessed. No deployment or email was performed. Searches used local files, SSH, Git repositories, and authenticated GitHub repository search. Commands ran as foreground commands; bounded searches and their limitations are recorded below. Raw, uncommitted path-only evidence is retained on zeta in `/tmp/psl-recovery/` for this run (temporary storage, not durable evidence).

The older `webapp/` is intentionally unchanged. A replacement quote form or invented function implementation would not establish recovery of the live source.

## Queries and method

Source extensions: `.ts`, `.tsx`, `.js`, `.jsx`, `.vue`, `.html`; hosting configuration: `.firebaserc`, `firebase.json`. Hidden and ignored files were included, with dependency/cache/credential directories excluded. Built files in `dist/`, `build/`, and `.next/` were eligible. Files over 25 MB were not read.

Content predicates, case insensitive:

- `Timeframe` and either `Origin` or `Destination` in the same file.
- `sendmail` and either `alias`, `nodemailer`, or `smtp` in the same file.
- `prosolutionlogistics`, `Thank you for contacting Pro Solutions`, `contact-ldgqw3kyla`, or `georgeanthonycrm`.
- Exact endpoint follow-up: `https://contact-ldgqw3kyla-uc.a.run.app` and `https://us-central1-georgeanthonycrm.cloudfunctions.net/sendmail`.

Initial WSL search used `rg -l -i --hidden --no-ignore --max-filesize 25M` with extension globs. Subsequent portable Python scans read eligible files and emitted only paths and predicate tags. Linux SSH searches used `nice -n 15 ionice -c 3 timeout`; Mac used `nice -n 15`; Windows used its installed Python in the SSH foreground. The Windows port has no nice/ionice equivalent applied.

ZIP and tar (`.tar`, `.tar.gz`, `.tgz`, `.tar.xz`) members were searched with the same source/config predicates without extracting them. Dependency/cache members were skipped. Git bundles were inventoried, but their packed objects were not decoded by the archive reader. Opaque VHD/WSL disk images, `.chk` recovered disk blocks, encrypted archives, and unsupported backup formats were not mounted or decoded.

Local Git checks discover repositories and inspect `git rev-list --all --reflog --no-walk` tips: local branches, remote refs, stash tips, and reflog tips including unpushed work. Each tip uses `git grep -I -l -i -E` for the above terms; matching blobs are classified by content. This covers saved tip trees, not every historical commit, unreachable object, or every older stash entry. Scans have time budgets, so not every discovered repository/ref was necessarily reached. Archives and Git checks have separate limits; per-repository timeouts are retained as gaps.

## Locations searched

Locations previously searched, supplied by the brief and not independently repeated as full searches: zeta home source grep; Mac home excluding Library; alphaSystem `C:\Users\georg` (Code, OneDrive, Pro Solutions, Documents, Downloads, Desktop, Scripts, Backups); `D:\code`; `E:` top level. Earlier negative results are context, not fresh verification.

This run searched:

| Location | Result |
| --- | --- |
| alphaSystem WSL `/home/alpha`, including prior `~/psl-fix/search/home_hits.txt` | Prior hits identify the known Next.js rebuild; broad rg and portable deep scan results below. |
| Mac `~/Desktop`, including `SD Card Backup 2026-10-29`, `~/backups`, `~/builds`, `~/Fleet` | 253 eligible files, 6 archives, no repositories; completed. One vendor crypto-market bundle matched generic quote words; inspected snippets identify unrelated market timeframes and HTTP origin properties. No project/endpoint match. |
| alphaSystem Windows `D:/`, `E:/`, `W:/` | Recursive source/config, archive and ref scans; see per-run results below. Broad D traversal was bounded and must not be interpreted as exhaustive. |
| Windows `D:/Backups`, `E:/Archive-from-W`, `D:/redact_recover`, `D:/redact_dump` | Targeted pass completed: 2,086 eligible files, 25 archives, 1 repository. No matching project, quote form, or function source. |
| Windows separate `E:/`, `W:/` pass | Completed: 3,551 eligible files, 381 archives, 2 repositories. Only unrelated vendor mail/quote terms. `W:/WSL/Ubuntu` and `E:/WSL/rescue` are disk-image directories, not proof their guest filesystems were searched. |
| Fleet `alpha@10.100.0.3` through `.10`, `/home` | All eight node addresses attempted with the same content predicates; per-node outcomes below. `.9` is this zeta host. |
| This worktree | Clean starting tree, no stash; `main`, lane branch and origin refs contain the established older site. |

Windows top-level inventory included `D:/Alcon` (source backups), `D:/Backups` (brainsync, D_Drive, HA, redis, WSL_SSD), `E:/Archive-from-W`, `E:/Downloads`, and WSL-image directories. Traversal excludes dependency/cache directories and has budgets; inaccessible/opaque storage is not a negative content result.

## GitHub

Enumerated 23 repositories owned by XiroEx and 111 by redbtn-io, including archived repositories. Organization-wide indexed code queries were issued separately for both owners with `gh search code --owner OWNER --limit 100 --json repository,path`:

- `"prosolutionlogistics"`
- `"contact-ldgqw3kyla"`
- `"georgeanthonycrm"`
- `"Thank you for contacting Pro Solutions"`
- `"sendmail" "alias"`, `"sendmail" "nodemailer"`, `"sendmail" "smtp"`
- `"Timeframe" "Origin" "Destination"`
- `"sendmail"`

Results: one `prosolutionlogistics` configuration hit in XiroEx/prosolutions; ten `georgeanthonycrm` hits across known Firebase projects; all other indexed queries returned no hits. These results are demonstrably incomplete: direct Git searches find endpoint references that GitHub search omits. Indexed search covers the searchable default branches, not every branch or every private/unindexed file.

To supplement the index, mirror-cloned and searched every branch/tag tip in XiroEx/prosolutions, redbtn-io/prosolutions, XiroEx/brinicole, XiroEx/crm, XiroEx/georgeanthony.net, XiroEx/peaksolution, XiroEx/personal-site, and redbtn-io/functions_old. The XiroEx site is the old simple form; all four Next.js branches are the rebuild, including `agent/alphaSystem-rescue-20261110-contact-logger-hardening`. No live quote source or deployed function implementation was recovered. The other hits are Firebase configuration or callers, not the function source.

An initial partial mirror of XiroEx/become enumerated a very large ref set and stalled fetching blobs for its first tree; that scan was stopped and replaced with complete clones of the candidates above. Its non-default branches remain a gap. All-branch cloning was not performed for every one of the 134 repositories. Organization-wide search was performed for all of them through the owner queries; it is not evidence that all their refs are clear.

Gists: both public-user and authenticated-owner inventories returned the same two XiroEx gists (one report, one 81-file editor settings/history sync). No source-extension or Firebase-config candidates were listed. The report gist was read through the GitHub API (17,857 characters), with no project/endpoint match. Gist settings/history contents were not downloaded. The redbtn-io gist inventory returned no gists. No live source was recovered from this inventory; it is not a full-text search of arbitrary gist metadata/history.

## Callers and compatibility

Confirmed references (no endpoint was called):

| Caller | Endpoint(s) | Evidence |
| --- | --- | --- |
| XiroEx/prosolutions older Vite form | contact and sendmail | `webapp/src/calls/contact.ts`, `webapp/src/calls/sendmail.ts`, `webapp/src/routes/Contact.tsx` |
| XiroEx/brinicole | contact | Both main and agent/alphaSystem: `webapp/src/app/calls/contact.ts` |
| redbtn-io/prosolutions rebuild | contact and sendmail | main, beta, agent/alphaSystem: `src/app/api/contact/route.ts` |
| redbtn-io/redbtn.io local copy on fleet .3 | contact | `/home/alpha/code/@redbtn/redbtn.io/webapp/src/calls/contact.ts`; Git remote verified as redbtn-io/redbtn.io |

This is a confirmed caller list, not proof there are no other callers. Shared contact behavior must not be replaced without compatibility review. If later implementation cannot preserve these callers, use a dedicated hardened function for Pro Solutions. The known open sendmail endpoint would still require a separately authorized shutdown or restriction plan.

## Result and remaining work

Step 2b applies. No source recovery is claimed and no honeypot, validation, rate limiting, Turnstile integration, server-side mail template, structured rejection logs, or one-request browser flow has been implemented. Those need the actual site/function source or a separately authorized rebuild. No application build or application tests are warranted for this documentation-only change; document integrity and whitespace checks are recorded in the lane report.

No new env variables are introduced. For the future implementation George must create a Cloudflare Turnstile widget for the production hostname(s), provide its public `VITE_TURNSTILE_SITE_KEY` and private `TURNSTILE_SECRET`, and choose an explicit configuration for enabling verification. No keys, SMTP credentials, or service-account files were recovered or committed. Runtime SMTP/environment requirements remain unknown because the deployed function source is missing.

## Repository inventory queried


XiroEx:

`XiroEx/XiroCore`, `XiroEx/become`, `XiroEx/jasmineleefit`, `XiroEx/become-mcp`, `XiroEx/brinicole`, `XiroEx/garages`, `XiroEx/prosolutions`, `XiroEx/georgeanthony.net`, `XiroEx/peaksolution`, `XiroEx/personal-site`, `XiroEx/rosedigitalimaging`, `XiroEx/crm`, `XiroEx/pickl.book`, `XiroEx/xiro-ui`, `XiroEx/ai`, `XiroEx/firebase-admin`, `XiroEx/blog`, `XiroEx/iptv-player`, `XiroEx/algo`, `XiroEx/fib-calculator`, `XiroEx/youtube-alarm`, `XiroEx/XiroEx`, `XiroEx/frontend`.

redbtn-io:

`redbtn-io/redbook`, `redbtn-io/redbtn.io`, `redbtn-io/HeroesUniverse`, `redbtn-io/xiro-docs`, `redbtn-io/koriq`, `redbtn-io/xirogames-identity`, `redbtn-io/redfinance`, `redbtn-io/reddlp-agent`, `redbtn-io/redoffice`, `redbtn-io/reddlp-console`, `redbtn-io/riskrepo`, `redbtn-io/redbtn`, `redbtn-io/redAct`, `redbtn-io/redworker`, `redbtn-io/redrun`, `redbtn-io/jfc`, `redbtn-io/redsync`, `redbtn-io/redatlas`, `redbtn-io/redorg-dashboard`, `redbtn-io/reddeck`, `redbtn-io/redGuard`, `redbtn-io/peaksolutions`, `redbtn-io/redsocial`, `redbtn-io/chat.redbtn.io`, `redbtn-io/redToken`, `redbtn-io/rednotify`, `redbtn-io/redloop`, `redbtn-io/redledger`, `redbtn-io/accounts`, `redbtn-io/redops`, `redbtn-io/redbilling`, `redbtn-io/redinvite`, `redbtn-io/redGen`, `redbtn-io/redscan`, `redbtn-io/panama-hats`, `redbtn-io/redboard`, `redbtn-io/discord-bot`, `redbtn-io/redorg`, `redbtn-io/webapp`, `redbtn-io/redrouter`, `redbtn-io/redfleet`, `redbtn-io/mcp-gateway`, `redbtn-io/rednote`, `redbtn-io/bellzonii`, `redbtn-io/korscan-gh-test`, `redbtn-io/redmeet`, `redbtn-io/redauth`, `redbtn-io/conversations`, `redbtn-io/redbtn-skills`, `redbtn-io/fleet-brain`, `redbtn-io/red-secrets`, `redbtn-io/redbtn-admin`, `redbtn-io/redbtn-cli`, `redbtn-io/registry`, `redbtn-io/reddoc`, `redbtn-io/redbuild`, `redbtn-io/redbtn-desktop`, `redbtn-io/dominion`, `redbtn-io/redController`, `redbtn-io/medshield-platform`, `redbtn-io/redbtn-browser`, `redbtn-io/redtv`, `redbtn-io/redstyle`, `redbtn-io/redstream`, `redbtn-io/red-track`, `redbtn-io/pita-grill-house`, `redbtn-io/app`, `redbtn-io/redcast`, `redbtn-io/prosolutions`, `redbtn-io/reddev`, `redbtn-io/connector-core`, `redbtn-io/redsites`, `redbtn-io/loop`, `redbtn-io/redhelper`, `redbtn-io/prodsecframework`, `redbtn-io/thesecblock.com`, `redbtn-io/medtech-site`, `redbtn-io/redbtn-cli-dist`, `redbtn-io/redsign`, `redbtn-io/footycaps`, `redbtn-io/medshield-site`, `redbtn-io/redscan-proof`, `redbtn-io/redpay`, `redbtn-io/redprint`, `redbtn-io/medshield-web`, `redbtn-io/redagent-releases`, `redbtn-io/redsec`, `redbtn-io/iq`, `redbtn-io/synchro`, `redbtn-io/red`, `redbtn-io/dashboards`, `redbtn-io/red-track-dashboard`, `redbtn-io/redlog`, `redbtn-io/redreward`, `redbtn-io/redgrid`, `redbtn-io/redCalendar`, `redbtn-io/redsurvey`, `redbtn-io/redterm`, `redbtn-io/bbq-site`, `redbtn-io/kyovoclub`, `redbtn-io/redtutorial`, `redbtn-io/reddiagrams`, `redbtn-io/fleet-orchestrator`, `redbtn-io/elite-fitness`, `redbtn-io/fitfinder`, `redbtn-io/mcp-google`, `redbtn-io/grid`, `redbtn-io/cypresspowerwashing`, `redbtn-io/ai`, `redbtn-io/functions_old`, `redbtn-io/google`.

## Final per-pass evidence

All SSH commands finished before publication. Initial broad WSL `rg` exited 124 after 600 seconds and produced no completed result set; that is a timeout, not a negative result. Its captured stdout was buffered inside the search wrapper. The three portable WSL follow-ups completed, with the limits below.

The portable scanner initially used 210 seconds for traversal, 270 for archives, and 345 for Git (360-second external timeout). Later passes used 100/160/210 seconds (240 or 360-second external timeout). Mac completed well within those budgets. Windows E/W and focused backup passes used their separately recorded traversal limits. These are phase deadlines measured from pass start, with checks between work units; individual archive/member or Git operations can overrun a phase deadline. A DONE marker means the bounded command finished, not that every object in its inventory was searched.

Counts are per pass and include repeated copies. Archive/repository columns are discovered inventories, not claims that every member/ref was read. File error counts do not measure inaccessible directories because the walker does not enumerate those. Directory symlinks were not followed automatically; Mac named roots and the .10 backup symlink were supplied explicitly.

| Pass / evidence file | Eligible files | Repositories discovered | Archives discovered | Limits and errors |
| --- | ---: | ---: | ---: | --- |
| `mac.log` | 253 | 0 | 6 | No phase limit reached; dependency/size exclusions still apply |
| `windows.log` | 9554 | 27 | 103 | traversal bounded; 1 Git operation errors/timeouts |
| `windows-ew.log` | 3551 | 2 | 381 | 3 archive errors |
| `windows-backups.log` | 2086 | 1 | 25 | No phase limit reached; dependency/size exclusions still apply |
| `wsl-deep.log` | 88 | 1 | 12 | traversal bounded; 1 Git operation errors/timeouts; 2 archive errors |
| `wsl-priority.log` | 719 | 11 | 13 | traversal bounded; 8 Git operation errors/timeouts |
| `wsl-rescue.log` | 10 | 0 | 129 | traversal bounded |
| `fleet-3.log` | 35263 | 91 | 202 | 30 Git operation errors/timeouts |
| `fleet-4.log` | 6067 | 10 | 15 | traversal bounded; 5 Git operation errors/timeouts |
| `fleet-5.log` | 48644 | 63 | 395 | Git bounded; 4 Git operation errors/timeouts |
| `fleet-6.log` | 11437 | 15 | 17 | Git bounded |
| `fleet-7.log` | 9138 | 23 | 53 | Git bounded |
| `fleet-8.log` | 14827 | 23 | 235 | Git bounded; 1 Git operation errors/timeouts |
| `fleet-9.log` | 118897 | 260 | 241 | traversal bounded; Git bounded |
| `fleet-10.log` | 3502 | 9 | 78 | 1 Git operation errors/timeouts |
| `fleet-10-backups.log` | 8788 | 60 | 437 | traversal bounded; archive bounded; Git bounded; 12 Git operation errors/timeouts |

WSL follow-up roots: `wsl-deep.log` = `/home/alpha`; `wsl-priority.log` = `/home/alpha/code`, `/home/alpha/code-rescue`, `/home/alpha/backups`, `/home/alpha/builds`, `/home/alpha/Fleet` (Fleet absent); `wsl-rescue.log` = code-rescue, backups, builds, in that order. Global phase limits mean later roots can receive only a partial pass. The rescue tree contains packed repository backups; bundles were inventoried but not decoded.

Fleet `fleet-N.log` = `/home` on `10.100.0.N`, all eight nodes completed bounded commands. `fleet-10-backups.log` = the explicit `/home/alpha/backups` symlink to `/mnt/backups`. Source/ref matches on .3 and .9 identify the known rebuild and callers, not the quote form. Other project matches are Firebase configuration. Non-vendor quote matches reviewed belong to Discord trading commands, financial performance code, and broker connector tests. One additional mail candidate, `/home/alpha/code/redrun-functions/send-email/index.ts`, was reviewed with string literals masked: it is a RedRun `handler(ctx)` with `ctx.body` and `EMAIL_*` variables, no Firebase `onRequest`, no alias input, and no Pro Solutions/project binding. It is not recovered source for either deployed endpoint. It was not copied or changed.

### Evidence checksums

SHA-256 of the completed temporary evidence files (path-only search output; not committed as raw logs):

- `mac.log`: `44ffef4275dca0aacb93deaa0df1371f2ef4781d54ac886e4e364e829ee47c2c`
- `windows.log`: `ea7ba6c598a56b1db607771846eaf03022c557cc6919ab18f9f3ec815f341b4a`
- `windows-ew.log`: `feda7954697f359d67c7b1a4f02faa389ad3719daa1e8089614c5e430cc77078`
- `windows-backups.log`: `8c9a08e7dc2d72867ec98ddbed928d23f4a4f6d43f240953a649cde9a7bd0f72`
- `wsl-deep.log`: `b709ab19310b1038c7cb5711b3ce960065ad1a48fb13bb893c946e3c6d0a94a9`
- `wsl-priority.log`: `ce0d3f54ba66b57d2bb7e735256d8df68288569eb92281d487931b2d082fb124`
- `wsl-rescue.log`: `f65eb831d91672f52223849a9b0d516544b0de70c985d5d94b59ffc861b11315`
- `fleet-3.log`: `c9b81798374c1f078997d317f088609ef3e7443bb84de10f90cee9f9cea02604`
- `fleet-4.log`: `f8d2b7389e28a95ce88a2158f972c9cad8a82d3cb21385955640fac3ba7f93ad`
- `fleet-5.log`: `c7b3de94f37ae3523ae77b535312916126dd4deb6e4e0469e1b14ad920d879f3`
- `fleet-6.log`: `e18eb4c1195a7838c46e710ee3978c9849e581295a45ad07cd710dd59c879199`
- `fleet-7.log`: `cc11b6a604d2db005062c82eac3fbf6c84183bf100e416277745396f2ca22c93`
- `fleet-8.log`: `24750e680aa042ef2462249a4a3f270690a172a1190a11246c6fa06ca81ac48e`
- `fleet-9.log`: `bb1c2490e48492d42c02297710bf1c4efd7166bfa286ee7fb0ffe6ec2a235ba0`
- `fleet-10.log`: `60e182cf06fae641698a281df829056a427ecdb1932646072957d46904eae0ec`
- `fleet-10-backups.log`: `59c3f677f1958130cac925a321b3cf6deca034ff0bcb4ee55e5fffc57e22571d`
- `github-refs-retry.log`: `fa6ac8bc581a688eedc4c7d643f77cbb1785fff6be3215e2d479481029347089`
