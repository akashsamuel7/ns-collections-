# Saree store

No packages to install. HTML, CSS and JavaScript.

1. Extract this ZIP.
2. Open index.html in your browser.
3. Edit products.js with your actual products, public business name and business contact number.
4. Put actual product photos in images/ (see the filename list there).
5. Replace the sample descriptions and prices. Set demo to false only when ready to receive real orders.
6. Test filters, search, bag and order link.

## Render deployment

Upload the extracted files and images folder to the root of a GitHub repository, then select that repository from Render > New > Static Site.
Use:
- Branch: main (or your actual branch)
- Root directory: leave empty
- Build command: echo "No build required"
- Publish directory: .

Select a free static site option if available. Review hosting limits before publishing. Render docs: https://render.com/docs/static-sites

This is a static catalogue, not a full e-commerce backend. No payments, order database or live inventory. Orders are requests through WhatsApp. Cart is stored on the customer's device. Use only a public business contact number; never put private data, passwords or payment credentials in this project.
