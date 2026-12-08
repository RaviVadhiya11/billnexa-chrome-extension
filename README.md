# BillNexa Chrome Extension v1.1
Standalone Manifest V3 billing studio by PixelFire Studio. No remote scripts, website access permissions or runtime dependencies.

## Download and test
Open Actions → Build BillNexa Chrome Extension → latest successful run → Artifacts → BillNexa-Chrome-Extension. The downloaded artifact ZIP now directly contains manifest.json and the extension files (no nested ZIP). Use this ZIP for Chrome Web Store submission, or extract once and select that folder in desktop Chrome at chrome://extensions → Developer mode → Load unpacked. Test using a non-sensitive sample invoice.

## Features
- Bills, invoices and estimates, product autocomplete, four currencies, per-item taxes and split CGST/SGST, three print styles.
- Business logo and uploaded or hand-drawn signature, local draft, searchable history and deletion.
- Direct multi-page A4 PDF (rasterized at 1654×2339 per page, not searchable text), JPG export (long combined image up to 16,000 px), browser print (alternative with selectable text).
- Light/dark workspace, totals by currency excluding estimates (document totals, not actual cash received), CSV export, JSON backup and restore.
- Local unencrypted browser storage only, limited by browser quota; keep backups and avoid simultaneous editing across tabs. No live payments, customer payment processing, login, cloud sync or ads. Tax fields are manual; not a certified GST compliance solution.

## Release checklist
Run GitHub Actions tests. Manually test all features in desktop Chrome: calculations, long Unicode names, multipage PDF/JPG, print, signature, backup restore, invalid inputs, storage errors and dark mode. Publish an accessible public privacy URL consistent with current behavior, take real listing screenshots, complete Chrome Web Store registration, disclosures and submission. Approval is not guaranteed.

## Future subscription
Proposed $2.99/month and $19.99/year, not live. Before activation, configure an approved merchant, hosted HTTPS checkout, authentication, server-side verified entitlements and webhook handling, cancellation/refund policies, and accurate disclosures. Never include PayPal secrets in extension code. No subscription buttons are shown until the backend is ready.

## Version 1.2 account and billing
Optional email signup/signin uses the existing shared PixelFire Studio Supabase project. Manual cloud backup stores one snapshot per user, with explicit upload confirmation. Free backups up to 240,000 bytes; proposed Premium up to 1,800,000 bytes. No automatic sync or Google Drive integration. Local use remains free. Auth tokens stay in memory, sign in again when required. Test email verification, two-account isolation, upload/restore/delete, and expiry. Do not change shared auth settings without checking other apps. Account deletion is handled by support.

BillNexa-specific RLS tables and edge function billnexa-cloud are deployed. Live PayPal checkout is disabled by default. Set separate Edge Function secrets BILLNEXA_PAYPAL_CLIENT_ID, BILLNEXA_PAYPAL_SECRET, BILLNEXA_PAYPAL_MONTHLY_PLAN, BILLNEXA_PAYPAL_YEARLY_PLAN, BILLNEXA_CHECKOUT_RETURN_URL (published HTTPS landing page). Create active USD $2.99 monthly and $19.99 yearly indefinite regular plans without setup fee or trial. Do not enable BILLNEXA_PAYMENTS_ENABLED=true until merchant approval and end-to-end payment, cancellation, renewal and failure tests. Status checks PayPal on demand; webhook reconciliation remains to be implemented before broad release. Never expose secrets. No payment activated from return URL alone.

## Public policy hosting
Repository Settings → Pages → Source GitHub Actions; run Publish BillNexa policies. Expected URL https://ravivadhiya11.github.io/billnexa-chrome-extension/privacy.html and terms.html. Verify accessibility before submission. Disclose optional email/authentication, user-provided billing details, logo/signature cloud backups, payment status if active, one account-service host permission, no browsing history or ads. Real screenshots and manual desktop testing remain required.

### BillNexa live plan configuration
The merchant-created monthly and yearly public PayPal plan IDs and GitHub Pages return URL are configured as server defaults. Optional environment overrides remain supported. Only the private live credentials BILLNEXA_PAYPAL_CLIENT_ID and BILLNEXA_PAYPAL_SECRET must be supplied for these defaults; leave BILLNEXA_PAYMENTS_ENABLED unset or false until payment verification and release testing are complete. Verify the live plans against PayPal and implement webhook reconciliation before activation.

### PayPal webhook setup
Register https://fijcsosmbndrlqkvanag.supabase.co/functions/v1/billnexa-paypal-webhook in the same Live REST app as the credentials. Select subscription created, activated, updated, expired, cancelled, suspended, payment failed, sale completed, refunded, reversed. Save the resulting webhook ID as BILLNEXA_PAYPAL_WEBHOOK_ID. The endpoint validates signatures with PayPal and logs only verified events associated with a known BillNexa subscription, with idempotent event IDs. Premium uses live PayPal checks plus a conservative block for later adverse payment events; webhook delivery and reconciliation must still be tested. Keep BILLNEXA_PAYMENTS_ENABLED false or unset until tests pass. The webhook does not itself grant Premium or create charges.

### Read-only payment diagnostics
In Supabase Edge Functions → billnexa-cloud → Test, use POST, legacy service_role authorization (select in dashboard, do not copy the token into chat), JSON body {"action":"diagnostics"}. The endpoint returns only verification booleans and missing webhook event names. It never exposes secrets or creates subscriptions. Keep payments disabled until the controlled tests and webhook delivery checks pass.

### Controlled live mobile payment test
Keep BILLNEXA_PAYMENTS_ENABLED=false. Set BILLNEXA_TEST_EMAIL only to a specific consenting test buyer's verified BillNexa account email; the server allows only that verified account to initiate the monthly plan while public checkout is disabled. Use https://ravivadhiya11.github.io/billnexa-chrome-extension/payment-test.html, sign in, open PayPal and stop before approval for a no-charge checkout test. For actual payment, use an eligible independent international buyer (India merchant accounts cannot accept domestic payments), with explicit approval and awareness of recurring charges. After return, sign in again, refresh membership, verify sale and webhook delivery, cancel and handle any refund in the merchant dashboard. Do not pay yourself. PayPal recommends sandbox testing. Remove BILLNEXA_TEST_EMAIL after the test. General payments remain disabled. No actual payment was initiated by this change.

## Version 1.3
Premium responsive account design with separate login/signup states, password visibility and confirmation, basic password guidance, resend verification, account overview and membership cards. Existing authentication and payment controls are retained. Passwords and sessions are not persisted by the UI. Test-mode checkout remains monthly only.

## Version 1.4 subscription release hardening
Premium now requires an active subscription, correct USD amount, current paid period, a uniquely matching COMPLETED PayPal transaction and no later adverse verified webhook. Unapproved checkout can be resumed with the original plan. Existing subscribers can cancel even if new checkout is disabled. Terms and privacy describe the external payment provider and actual availability. The automated backend tests simulate PayPal responses; they do not create real subscriptions or charges. Public payment activation remains controlled by BILLNEXA_PAYMENTS_ENABLED; do not mark real payment lifecycle verified from mocked tests.

## Version 1.4.1
Production web account portal supports both subscription plans when server configuration allows, with the old verification URL retained for compatibility. PayPal return page provides account navigation without claiming that a payment succeeded. No store submission has been made.

## Version 1.5.0
Selected navy and gold Billing Studio layout: navigation sidebar, business/invoice/customer cards, live line amounts and bill summary, colored export dock, responsive layout and account shortcut. Existing document fields, calculation, export, local storage, cloud and PayPal retained. Mockup-only extras (QR payment, discount, separate customer directory and premium templates) are not represented as working features.

## Version 1.6.0
Existing billing editor now supports percentage discount before tax, quotations, purchase orders, receipts and delivery challans, and ten invoice color themes (three free, seven Premium). Business workspace uses separate local data storage, manual inventory movements, contacts, profiles, ledger and income/expense reporting. Paid editing checks live server entitlement; viewing/export/deletion remain available. Client-side access controls are not DRM. Separate local backup; no automatic stock deduction, accounting integration or cloud synchronization.

UPI QR maker generates a standalone INR payment QR locally, with a bounded version-5-L byte-mode implementation checked against a reference matrix. It does not embed QR into invoices, validate account ownership, or confirm payments. Barcode supports EAN-13 only. Neither feature requires a third-party server.

## Version 1.7.0
20 named invoice templates (5 free and 15 Premium) use seven header arrangements, three table treatments, three totals positions and four finishing styles. Template selection is preserved with each document. Existing color-theme records migrate to a matching layout. PDF/JPG/Print use the same canvas renderer; the editable HTML preview mirrors layout settings. Premium selection and export check verified server membership. All templates support all document types; template names do not change document type or legal compliance.

## Version 1.8.0
Selected navy/teal BillNexa artwork replaces all four extension icon sizes. 36 selectable invoice currencies, with ISO codes displayed on documents, currency-specific minor units in billing, CSV, PDF/JPG/print and Khata/report amounts. Product price suggestions are currency-specific. Changing currency does not convert entered prices. PayPal subscriptions remain USD; standalone UPI QR is INR only.
