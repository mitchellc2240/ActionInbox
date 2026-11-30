# ActionInbox

ActionInbox turns pasted email or a screenshot into a summary, suggested tasks, and an editable draft reply. Accepted tasks appear on the calendar and can be prioritized. Plans and completion states are saved to the signed-in account. Free includes 20 analyses per UTC calendar month, Plus ($5.99/month) includes 200, and Pro ($12.99/month) includes 500. The service retains a 200-analysis global daily capacity limit. Monthly allowances reset on the 1st, separately from the billing renewal date. Failed requests release their exact reservation, including across day/month boundaries. All plans include core features and AI preferences.

## Deploy the beta

Set these server-side environment variables in the Vercel deployment environment.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Pooled Neon connection for the same branch and database configured for Neon Auth |
| `NEON_AUTH_BASE_URL` | Neon Auth base URL for that branch |
| `NEON_AUTH_COOKIE_SECRET` | Random secret of at least 32 characters, unique to this environment |
| `OPENAI_API_KEY` | OpenAI project key with access to the Responses API and GPT-5.4 mini |
| `ACTIONINBOX_SUPPORT_EMAIL` | Optional address for help; shown on Account, Privacy and Terms |
| `STRIPE_SECRET_KEY` | Stripe secret or restricted key (`sk_`/`rk_`, test or live) |
| `STRIPE_PRICE_ID` | Active fixed monthly or yearly recurring price from the same Stripe environment |
| `STRIPE_WEBHOOK_SECRET` | Signing secret (`whsec_…`) for the `/api/stripe/webhook` endpoint |
| `ACTIONINBOX_SITE_URL` | Public production origin, such as https://action-inbox-sooty.vercel.app |

`ACTIONINBOX_DEMO_CODE` is no longer used; remove it from Vercel.

Apply [002_workspace.sql](db/002_workspace.sql), [003_beta_usage.sql](db/003_beta_usage.sql), [004_analysis_preferences.sql](db/004_analysis_preferences.sql), [005_reply_sign_off.sql](db/005_reply_sign_off.sql), [006_billing_environments.sql](db/006_billing_environments.sql), and [007_billing_subscriptions.sql](db/007_billing_subscriptions.sql) in order using the Neon SQL Editor for that branch and database. Add the production site origin to Neon Auth's trusted domains. Enable email/password signup and configure verification and mail delivery for the branch. See the [Neon Auth production checklist](https://neon.com/docs/auth/production-checklist).

Deploy the commit to Production after saving these settings. Vercel automatically builds pushes to its configured production branch when the Git integration is active. Verify with two independent accounts in separate browser sessions.

1. Visit `/account` and finish signup and sign-in.
2. In `/workspace`, paste a fictional email with an explicit deadline or upload a screenshot of one. Confirm a summary, suggested tasks, a due date, and a draft reply.
3. Accept one task and decline another. Confirm only the accepted task appears on the calendar. Save a priority and edit the reply. Reload and confirm both edits persisted.
4. Sign in with the second account and confirm it has an empty history, then save a different plan and check that it appears only for that account.

## Run locally

Use Node.js 20.9 or newer and install dependencies with `npm ci`. Set the environment variables in an untracked `.env.local` pointing to a development Neon branch. Run `npm run dev` and visit http://localhost:3000/account.

Run `npm run typecheck`, `npm test` and `npm run build` before deploying. `npm test` covers deadline parsing in `src/lib/deadlines.test.ts`.

## Verify Stripe checkout

In Stripe's test environment, create an active product and fixed recurring price. Set the three Stripe/site variables above in Vercel Production, then redeploy. Enable the Stripe customer portal for that test environment.

Sign in and open Account → Subscription. The app displays the price from Stripe. Continue to checkout, use test card 4242 4242 4242 4242 with a future expiry and any three-digit CVC, and finish the test payment. Confirm the return page says payment is confirmed and the subscription is active. Refresh to check persistence, then open Manage subscription. Also cancel a fresh checkout and confirm the cancellation message. Test mode moves no money.

Subscription access is verified server-side against Stripe, matching only configured Plus/Pro price IDs in the key’s mode. Existing supporters on STRIPE_PRICE_ID receive Plus without changing their subscription or price. If Stripe cannot be verified, analysis pauses instead of guessing a plan or consuming allowance. Webhooks also record subscription status for support. Saved plans remain accessible.

## Stripe webhook

Apply `db/007_billing_subscriptions.sql`. In Stripe (live and test separately), add an endpoint at `https://<site>/api/stripe/webhook` listening for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed` and `invoice.payment_failed`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET` and redeploy. A restricted key needs read access to Subscriptions and Checkout Sessions. Until the secret is set, the endpoint answers 503 and nothing else changes.

## Switch checkout to live mode

Apply 006_billing_environments.sql before deploying the code that reads billing_customers_by_mode. This keeps existing test customers in the test environment and creates a separate live customer per user when needed.

Copy the product to live mode in Stripe and use the new live price ID. Replace STRIPE_SECRET_KEY with a live secret key and STRIPE_PRICE_ID with that live recurring price ID in Vercel Production. Enable the customer portal in Stripe live mode. Redeploy, confirm the public account page displays the expected price and recurring terms, and confirm the checkout redirect uses a live session. Live checkout accepts real payments.


## Monthly plans and personalization

Run `db/008_personalization_and_monthly_usage.sql` after migrations 002–007, before deploying this release. It adds per-account JSON preferences, monthly usage, global daily capacity, and request reservations. It preserves existing usage counts. Changes to preferences apply to new analyses only.

- `STRIPE_PRICE_ID`: existing USD $5.99/month recurring Plus price; existing supporters retain it.
- `STRIPE_PRO_PRICE_ID`: USD $12.99/month recurring Pro price. Production defaults to the owner-supplied live price `price_1UhcFiAPIm553ka1F9jfd0yv`; test mode requires its own test Pro price.
- Never put Stripe or OpenAI secrets in `NEXT_PUBLIC_` or browser variables.
- In Stripe’s customer portal, enable payment method updates, cancellation, and subscription changes; allow both Plus and Pro products/prices. Switching plans opens a Stripe confirmation screen. If switching is not configured, the app falls back to Manage billing without creating a second subscription.
- For restricted Stripe keys, allow reading Prices/Products/Subscriptions/Customers and creating Checkout Sessions/Billing Portal Sessions. Existing customer creation also needs Customers write.
- Optional preferences include role context, recipient names, writing instructions, reply length, priority rules, time zone, numeric date format, and clearly labeled proposed dates for undated tasks.
- The app does not advertise multiple preference profiles or batch processing; those are future features.


## Manual tasks, archives, and Outlook

Apply `db/009_plan_archives.sql` before this release. Archive/restore actions always filter by the signed-in owner; archived plans remain saved but are excluded from Calendar. Bulk selection is limited to the current page (25, plus a deep-linked plan). Permanent deletion remains a separate confirmed action.

Manual tasks are immediately accepted, use no AI analyses, and support optional date, priority, and plan notes. Create a new plan or append to an active saved plan. Plans support up to 100 task slots; task indexes remain stable when tasks are deleted.

Your account name is displayed separately from optional aliases. Both are always included as recipient identity hints for new analyses.

The Pro Outlook integration uses Office.js ReadItem permissions and the Office dialog API, not mailbox OAuth. Install `/outlook-manifest.xml` following `/outlook/setup`. Only the selected email is read on a user click. It stays in client memory until a signed-in Pro user explicitly submits Analyze email. No email text is placed in URLs, browser storage, or a transfer database. The server checks Pro again before reserving an analysis. Cross-window messages are restricted to the app origin; all existing routes retain frame protections except the Outlook pages, which allow only self and named Outlook origins.

Outlook setup requires sideloading (or Microsoft 365 admin deployment) and DialogApi 1.2 support. Manifest validation is not a substitute for testing in the actual Outlook host. Automatic mailbox monitoring remains outside this integration.


## Daily brief and account navigation

Apply `db/010_completion_history.sql` before deploying the overview release. Signed-in homepage visits and normal sign-ins now open `/overview`; the Outlook dialog keeps its own return destination. Overview, Workspace, Calendar, and Account share the same name-based initials Account link. The overview uses saved tasks and local calendar dates and makes no AI calls. Active accepted open tasks supply priorities and upcoming counts; pending suggestions and archived work are excluded from those counts. Completion timestamps are recorded on task changes, and undoing a completion removes its timestamp. Weekly progress includes dated completions from archived plans. Legacy completed tasks have no invented completion date and are shown separately. Weeks begin on Monday and include weekends.
