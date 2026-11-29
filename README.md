# ActionInbox

The free beta turns pasted email or a screenshot into a summary, suggested tasks, and an editable draft reply. Accepted tasks appear on the calendar and can be prioritized. Plans and completion states are saved to the signed-in account. The beta allows 20 analyses per account and 200 across beta accounts per UTC day; failed analyses are not counted. An optional Stripe subscription supports development and does not gate any features.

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

Subscription status is read directly from Stripe on the Account page. Webhooks also record it in `actioninbox.billing_subscriptions`, which the page falls back to if Stripe can't be reached. The free beta workspace remains accessible to all signed-in accounts.

## Stripe webhook

Apply `db/007_billing_subscriptions.sql`. In Stripe (live and test separately), add an endpoint at `https://<site>/api/stripe/webhook` listening for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed` and `invoice.payment_failed`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET` and redeploy. A restricted key needs read access to Subscriptions and Checkout Sessions. Until the secret is set, the endpoint answers 503 and nothing else changes.

## Switch checkout to live mode

Apply 006_billing_environments.sql before deploying the code that reads billing_customers_by_mode. This keeps existing test customers in the test environment and creates a separate live customer per user when needed.

Copy the product to live mode in Stripe and use the new live price ID. Replace STRIPE_SECRET_KEY with a live secret key and STRIPE_PRICE_ID with that live recurring price ID in Vercel Production. Enable the customer portal in Stripe live mode. Redeploy, confirm the public account page displays the expected price and recurring terms, and confirm the checkout redirect uses a live session. Live checkout accepts real payments.
