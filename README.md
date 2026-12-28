# VYRNOK owner preview

Static HTML, CSS and JavaScript. No package installation or build is required.

## Local review

From the repository root run the following commands, then open [the loopback preview](http://127.0.0.1:8000/). Ctrl+C stops the server.

```sh
node --check examples.js
node --check site.js
node --check vyrnok-email.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

- `index.html` contains the page, metadata, overview diagram, FAQ and native planner dialog.
- `style.css` defines colours, typography, responsive layouts, focus and motion preferences.
- `examples.js` holds the services, industry examples and step-by-step simulations. Load it before `site.js`, which uses the same service and industry names in the planner.
- `vyrnok-email.mjs` provides the email draft link. Set `BUSINESS_EMAIL` to an approved public recipient, or leave it empty to hide the link. Serve this file with a JavaScript MIME type.
- `assets/` includes the original Cipher wordmark, favicon, archived artwork and Inter fonts. The light-surface wordmark uses the original paths with dark ink. Manrope Latin variable comes from @fontsource-variable/manrope. Keep both font licences. `share.png` is the 1200 × 630 social preview.

## Private preview smoke test

Use a new empty directory outside the checkout. On Linux, run these commands from the project root to copy the runtime files and font licences, then serve only that directory on loopback.

```sh
preview_dir=$(mktemp -d /tmp/vyrnok-preview.XXXXXXXX)
echo "$preview_dir"
cp --parents index.html style.css site.js examples.js vyrnok-email.mjs assets/*.woff assets/*.woff2 assets/*.svg assets/*-LICENSE.txt "$preview_dir/"
python3 -m http.server 8017 --bind 127.0.0.1 --directory "$preview_dir"
```

In another terminal at the project root, run `node tests/preview.cjs http://127.0.0.1:8017/`. This optional test requires Node 22 and Playwright with Chromium and Firefox. Set `NODE_PATH` to an existing test installation’s node_modules directory and optionally set `CHROMIUM_PATH` and `FIREFOX_PATH` to compatible browser executables. The test overwrites the clipboard with fictional text. It inspects the email link without opening it.

## What the preview does

All examples are scripted with fictional data. No business systems are connected. The planner validates industry, service and a short description. It generates an editable local brief and selects it for manual copying if clipboard access fails. Closing the dialog clears its answers. Open email draft prepares a local `mailto:` link for `vyrnokai@gmail.com`. The visitor reviews and sends the message in their email app. Blank or oversized briefs have no email link. Copy remains available. The site has no submission endpoint, storage or analytics.

Test narrow and wide viewports, keyboard navigation, demo pause/resume/replay, each scenario including reset, industry and solution presets, FAQ, invalid input, copying with clipboard access denied, and Escape focus return. Check the network panel for local asset reads only.

## Enabling enquiries later

The draft link is independent of any future server submission feature. Proposed **server-only** defaults for a future handler are below.

```ini
ENQUIRIES_ENABLED=false
ENQUIRY_CHANNEL=
ENQUIRY_DESTINATION=
```

1. Confirm the owner-approved business email or WhatsApp number. Set the channel to `email` or `whatsapp` and verify delivery to that recipient in a private test environment. Store provider credentials in the backend's secret manager.
2. Implement a same-origin HTTPS endpoint such as `POST /api/enquiries`. Keep the destination fixed on the server. Validate and limit inputs, protect against abuse, restrict access and avoid logging the brief or personal data. Keep submission disabled if configuration is incomplete.
3. Agree on privacy, retention and consent with the owner. Add labelled full name, business email, optional company and preferred contact method only once needed. Include the purpose of collection, the recipient and an explicit send action separate from Copy.
4. Test failure, retry, duplicate requests, keyboard access and receipt with fictional data. Retain answers on failure. Report only the acceptance or delivery state the backend actually confirms. Enable the feature after approval.

## Future deployment

- Approve service descriptions, estimates, founder copy, enquiry handling and support scope. Test real AI and integrations separately against approved sample cases, access limits and human handoff rules.
- After owner approval, configure a static HTTPS host, compression and asset caching. Publish only `index.html`, `style.css`, `examples.js`, `site.js`, `vyrnok-email.mjs` and the runtime assets with their licences. Omit the archived metallic artwork. Preserve relative paths. Verify the deployed subpath and all fragment links in a private staging environment.
- Keep the robots meta tag on previews. After ownership of the planned domain is verified, set the production canonical and `og:url` to the confirmed HTTPS origin and base path. Add an absolute `og:image` for `assets/share.png`, dimensions 1200 × 630 and descriptive alt text. Check social previews and redirects.
- Obtain final public launch approval before publishing or enabling discovery. Remove the preview robots meta tag only for approved production. Recheck indexing headers, browser behaviour, accessibility and mobile Lighthouse scores on the final host.
