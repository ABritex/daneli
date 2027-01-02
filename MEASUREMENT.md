# Dan-Eli search and measurement

This applies only to the public portfolio at https://dan-eli.vercel.app/. The admin, database permissions and media hosts have no collection responsibilities.

## Production switches

All three switches default off. Use the value `1` only in the Production environment of the [daneli project](https://vercel.com/abritexs-projects/daneli) after the checks below. A new production build is required for changes. Set a switch to `0` or remove it and rebuild to stop future loads. Never set the derived NEXT_PUBLIC_DANELI_* variables yourself.

| Switch | Prerequisites |
| --- | --- |
| `DANELI_GA4` | In [dan-eli property 565892282](https://analytics.google.com/analytics/web/#/a417462603p565892282/admin/streams/table/16421965815), verify stream 16421965815, origin above and measurement ID `G-L5T1LRXNHK`. Disable Enhanced Measurement for this stream before activation. Browser history, form interactions, site search and other automatic events were on at review. Confirm user-provided data collection is off and no second tag, linked destination, GTM trigger or hosting injection collects these events. |
| `DANELI_WEB_ANALYTICS` | Confirm standard free Web Analytics is enabled and unpaused for [this project](https://vercel.com/abritexs-projects/daneli/analytics). The overview offered Enable while the Analytics menu offered Disable. Resolve that discrepancy before activation. No custom events. |
| `DANELI_SPEED_INSIGHTS` | Confirm the [project](https://vercel.com/abritexs-projects/daneli/speed-insights) is still on free Speed Insights with shared usage available. The free SDK starts collection on deployment when enabled and permitted. Keep the 0.1 event sample until representative volume is known. |

Recheck [team usage](https://vercel.com/abritexs-projects/~/usage) and [Hobby eligibility](https://vercel.com/legal/terms) before enabling either Vercel switch. Hobby requires personal or non-commercial use. Confirm this portfolio qualifies, especially if it is used to sell services. Skip collection if uncertain. No trials, upgrades, Plus or paid add-ons.

At review the Hobby team reported zero events for both services over the displayed 30 days. [Web Analytics](https://vercel.com/docs/analytics/limits-and-pricing) includes 50,000 monthly events shared by the team and pauses after a three-day grace period over the limit. [Speed Insights](https://vercel.com/docs/speed-insights/limits-and-pricing) shares 10,000 events over a rolling 30 days. At the limit it pauses for at least 14 days and while usage remains above half. One visit can produce multiple metrics. Sampling is probabilistic. Recheck totals across all projects after launch and weekly. Leave headroom for the rest of the team and reduce sampling or disable the service if projected totals approach the limits.

## Consent and verification

The existing Privacy dialog in the footer and contact form offers Allow, Decline and withdrawal when collection is configured. The browser stores the choice for the active set of providers. Changing that set requires a new grant. Nothing is queued for earlier visits. Unknown paths, unpublished work, URLs with query strings or fragments, and referrers with paths or parameters are excluded. This deliberately reduces coverage. No form values, submission events or campaign parameters are collected by this integration. Refusal stops future collection and clears accessible GA cookies. It cannot retract delivered events.

A single root observer sends [manual GA4 page views](https://developers.google.com/analytics/devguides/collection/ga4/views) with automatic config views disabled. The Next SDKs own Vercel views and vitals. Vercel filters recheck consent and the current public URL at send time. No GTM container is loaded. Google script and connection exceptions in the CSP are conditional on the GA4 production switch.

Run `bun test lib/measurement.test.mjs` for offline checks with fabricated browser state. Use a separate test process for the existing security tests. In an explicitly authorized production check, inspect script loads and requests separately. Expect zero requests before opting in and none after withdrawal. Check one view on grant and each completed page navigation including Back and Forward. Review redacted payloads, CSP, response status and destinations. Verify GA4 Realtime or DebugView, Vercel page counts and sampled vitals separately. A script fetch or successful HTTP response alone cannot establish dashboard attribution. Avoid real submissions, repeated reloads or increased sampling to force results.

## Search

The [URL-prefix property](https://search.google.com/search-console/index?resource_id=https%3A%2F%2Fdan-eli.vercel.app%2F) reported verified ownership by HTML file. Preserve the file path and bytes, and retain existing metadata. The sitemap was successfully read with 13 discovered URLs. The earlier indexing report showed one indexed and twelve discovered without indexing. The stored homepage inspection agreed on the canonical. Snickers had no recorded crawl or selected canonical. No live inspection or submission was made.

The canonical origin is pinned in `lib/site.ts`. Preview responses have an additional noindex header. Verify the production reader has the published catalog before release. A credential-free build uses empty static works. Check the actual published sitemap against public work links after deployment with permission. Known public pages should return 200 with matching canonicals, trailing slash variants should redirect once, and unknown work must stay out of the sitemap. [Next streaming](https://nextjs.org/docs/app/api-reference/file-conventions/not-found) can return 200 with noindex for a missing slug. Review the next Search Console crawl and indexing reports before deciding on any further action. A successful sitemap does not guarantee indexing.
