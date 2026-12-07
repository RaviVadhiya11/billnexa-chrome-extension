# BillNexa v1.4.1 — production verification, 2026-12-07

- Build and browser QA passed: 14 browser test groups, with simulated account and payment responses.
- Earlier live backend QA passed authentication, cloud backup and isolation checks.
- Read-only production PayPal verification: [run 47871768531](https://github.com/RaviVadhiya11/billnexa-chrome-extension/actions/runs/47871768531).
- Live API authentication, monthly and yearly plan configuration, webhook URL and required event subscriptions verified; no missing event types; payment switch enabled at check time.
- One existing subscription is APPROVAL_PENDING; zero verified paid subscriptions and zero completed payment events at check time. No payment created, no charge attempted.
- Temporary diagnostics endpoint closed after review.
- Real buyer approval, payment settlement, paid entitlement, renewal, refund and cancellation delivery are NOT verified on live money. Simulated lifecycle tests do not replace those checks.
- Chrome Web Store submission remains on hold per publisher instruction. No submission made. If public checkout should be held pending validation, publisher can set BILLNEXA_PAYMENTS_ENABLED=false.
