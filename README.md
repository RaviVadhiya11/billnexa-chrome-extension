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
