# BillNexa Chrome Extension
A standalone Manifest V3 billing studio by PixelFire Studio. No website browsing permissions, external scripts, network requests or runtime dependencies.

## Test
1. Download the repository ZIP (Code → Download ZIP) or the build artifact from Actions.
2. Extract it on a desktop computer.
3. Open chrome://extensions, enable Developer mode, select Load unpacked and choose the folder containing manifest.json (extension/ in the source).
4. Pin BillNexa, click Open billing studio and create a test invoice.
5. Use Print / Save PDF and select Save as PDF in Chrome's print dialog.

## Implemented
- Invoice, bill and estimate; business/customer data, tax IDs, product autocomplete, four currencies.
- Per-line tax and split CGST/SGST display, logo/signature upload, three invoice styles.
- Live preview, A4 printing, local draft, saved invoices, search, deletion, JSON backup.
- No cloud sync, direct PDF/JPG generation, account login, payment or Premium activation in this initial release. PDF output uses Chrome's print dialog. JSON export is for backup/reference only (no import yet). Local data is not encrypted. Tax fields are user-entered, not a certified GST compliance solution.

## Build / release
GitHub Actions runs dependency-free Node tests and packages only extension/ contents into billnexa-chrome-extension.zip. The manifest must be at the ZIP root. Download the artifact and extract the inner ZIP for upload. Browser testing, public hosted privacy policy, store listing assets, review and developer registration are still required. Do not claim subscription or cloud features in the store listing.

## Future payments
Proposed pricing $2.99/month and $19.99/year, not active. Use an external HTTPS checkout and authenticated server-side payment verification, not payment secrets or client-side entitlement flags in the extension. Provide cancellation, refunds and region-appropriate gateways before selling.
