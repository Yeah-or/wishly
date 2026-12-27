<p align="center">
  <img src="public/cover.webp" width="780" alt="A lavender envelope tied with a satin ribbon" />
</p>

<h1 align="center">Wishly</h1>

<p align="center">
  Paste a product link. Check the details. Save it to a wishlist.
</p>

<p align="center">
  <a href="https://yeah-or.github.io/wishly/"><strong>Open Wishly</strong></a>
  · <a href="#running-locally">Run locally</a>
  · <a href="https://github.com/Yeah-or/wishly/commits/main/">Commit history</a>
</p>

Wishly is a responsive wishlist app with a Ukrainian interface. It looks for a product's name, photo, price, currency and description on a public store page. Every field can be corrected before saving.

## Using Wishly

1. Copy a public product URL and paste it into the main field. Pasting starts the lookup. If you type a URL, press Enter.
2. Review the product card and choose a list. Use the optional **Size** and **Color** fields for exact preferences such as `EU 42.5` and `Midnight Navy`. You can fill either field, both, or neither. Notes are separate.
3. Save the wish. Untouched sample cards disappear when you add your first product.
4. Mark favorites with the heart, search by title, size, color, store or note, and mark gifts as received. Saved sizes and colors appear on cards, in the detail view and in shared lists.

The initial collection contains eight examples. Prices are snapshots. Always check the retailer for availability and the current price.

## Personalizing a list

Open **Оформлення** (the palette icon on small screens) to preview six cover themes. Each list keeps its own theme, optional occasion, date, note for friends and portrait. The browser re-encodes the portrait into a small square JPEG before saving it. Anyone with the link can see the cover details, including the date and message. The share dialog lets you exclude the portrait to reduce link size. Existing links without a cover still open.

Guests see favorites marked with ribbons and can use **Бюджет** to show gifts at or below a preset or custom price. Each budget uses a single currency. Items with no price or a different currency are hidden while a limit is active. Filters and search do not remove gifts from a shared list.

## Sharing a wishlist

1. Open **Share** on the list you want to send. Add an optional display name and decide whether to include notes. Use the preview to see the guest page before copying the link. You can also send an editable text message.
2. Anyone with the URL can open the read-only page without an account. Guests can search, sort, see favorites and variants, and open the store. Received gifts, other lists, full descriptions, local item IDs and preferences stay out of the link.
3. Choose **Save to friends** on a shared page to bookmark it in this browser. Go to **My wishlist** to return to your own list. **My wishlists → Friends' wishlists** opens saved links. You can also paste a Wishly link into the main product field.
4. Send a new link after editing. A random public label distinguishes each list, even if its contents match another list. When a friend opens a revised link they can replace the saved version explicitly.

The base URL opens the visitor's own browser storage. A URL ending in `#w/<public label>/<data>` carries a snapshot of one list. The fragment contains compressed or plain UTF-8 JSON encoded with Base64url. Browsers omit fragments from HTTP requests. Anyone who obtains the link can read, modify or forward its contents. The label does not authenticate an author. Links cannot be remotely updated or revoked. Review notes and URLs before sharing.

Snapshots support up to 100 wishes, a 60,000-character fragment and 256 KiB of uncompressed data. Messaging apps may truncate long links. Split large lists or use the text option if needed.

## How link imports work

| Environment | First attempt | When data is missing |
| --- | --- | --- |
| GitHub Pages or standalone HTML | Browser request to a public URL, subject to CORS | Optional Microlink preview or manual entry |
| Local Node.js server | Same-origin product endpoint with redirect and IP checks | The same optional fallback |
| Private Worker | Authenticated endpoint behind a trusted identity gateway | The same optional fallback |

The parser reads JSON-LD products and offers, Open Graph, microdata and common price fields. Stores can block requests, render content only after running JavaScript, or publish incomplete metadata. An unavailable product can still be saved by hand. Prices are refreshed on request. Sorting groups prices by currency, without applying exchange rates.

## Data and privacy

- Wishlists, preferences, notes, public labels and bookmarked links are stored in the current browser's local storage. They do not sync between browsers or devices. Clearing site data removes them.
- The browser requests external product images from their hosts. When enabled, [Microlink](https://microlink.io/) receives the public product URL to extract metadata. Permission can be changed in the profile menu. The service may apply request limits.
- Use public product pages only. Avoid checkout links, account pages and links containing personal details or access tokens.

## Running locally

Use Node.js 22.13 or later. No npm package installation is required.

```sh
git clone https://github.com/Yeah-or/wishly.git
cd wishly
npm test
npm run build
npm run dev
```

Open [http://127.0.0.1:4718](http://127.0.0.1:4718). Rebuild after editing source files. The build also writes a standalone page to `outputs/Wishly.html`. Use that file when opening the app from disk. The source entry point uses ES modules and needs an HTTP server.

## Project layout

| Path | Responsibility |
| --- | --- |
| `index.html`, `style.css`, `app.js` | Responsive interface, list management, sharing and browser storage |
| `customize.mjs`, `customize.css` | Per-list design editor and portrait preparation |
| `cards.css`, `photos.mjs` | Card layouts, image backgrounds and interaction feedback |
| `share.mjs` | Public fields, versioned snapshot format, compression and link validation |
| `examples.mjs`, `public/` | Starter collection, product photos and gift illustration |
| `common.mjs`, `parse.mjs` | URL handling, product metadata, prices and currencies |
| `browser-import.mjs` | Direct browser requests and the optional preview provider |
| `remote.mjs`, `ip.mjs`, `server.mjs` | Bounded server retrieval and loopback-only development server |
| `worker/index.js` | Optional private endpoint for an identity-aware host |
| `scripts/` | Standalone HTML and Worker build, plus artifact validation |
| `*.test.mjs` | Offline tests for the parser, import flow and wishlist state |

GitHub Pages serves the repository root from `main`. The public version does not run server code. The optional Worker expects a gateway that authenticates visitors and replaces any incoming user identity headers. Do not expose that entry point directly.

## Image credits

The six envelope covers and gift illustration were generated for Wishly. The demo collection uses product photography from retailers for illustration. The products, brand names and photographs belong to their respective owners. See [image credits](CREDITS.md) for attribution.
