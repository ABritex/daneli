# Portfolio release controls

Keep the public app on its read-only portfolio database login. Never supply admin credentials, auth secrets or upload keys to this project. Rotate credentials that were previously shared and review access to old deployments. Keep previews and CI separate from live mailboxes.

## Privacy operations

The Privacy link describes Gmail delivery and manual deletion. Check that the public email address and the destination inbox are monitored by the authorized operator. Review old messages and attachments regularly. For a request, verify the requester with minimum information, locate the relevant conversation and copies, and handle corrections and deletions in the mailbox, including Sent and Trash where applicable. Explain any required exceptions or provider backup limitations to the requester. The portfolio cannot purge mailboxes, provider logs or backups. Confirm actual retention periods and the notice against [National Privacy Commission guidance](https://privacy.gov.ph/the-right-to-be-informed/).

Tag Manager remains disabled. [Optional measurement](MEASUREMENT.md) requires a production switch, the exact public origin and visitor consent. Keep the Google switch off until the stream's automatic events and any other emitters have been reviewed. Search Console verification and crawling work independently.

## Local limits

Each warm process keeps short-lived keyed counters. Each API has its own ten-minute window and allows five attempts per IP. The contact route also caps all attempts at 30 and PDF at 60 per process. New instances start empty. Local development outside Vercel uses a single client bucket. There is no global billing cap. Review provider quotas, spend alerts and delivery errors separately.

Set DISABLE_CONTACT=1 or DISABLE_PDF=1 and redeploy to pause an endpoint. Remove the variable and redeploy to resume. An emergency firewall deny rule can block an affected path before redeployment.

## Optional Vercel firewall

1. In the public project, review recent requests per client, existing rules, plan limits and pricing. Open Firewall and create a custom rate limit matching POST and the exact path /api/contact. Avoid rules on normal HTML pages, images and crawlers.
2. Start with five attempts per IP per ten-minute fixed window. Use log mode first. Review the draft and publish only when approved. Check matches for shared networks. If only one rule is available, prioritize contact. With another rule available, do the same for POST /api/resume/pdf.
3. Once the matches look correct, switch to rate limiting with HTTP 429 and publish the change. Test the threshold on a private preview using a dummy mailer and test data. Verify requests recover after the window and normal page visits work. Disable the rule and publish the rollback if it blocks legitimate use.

See [Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) for current limits. Hobby allows one rate limit rule per project. These instructions do not configure the live firewall.
