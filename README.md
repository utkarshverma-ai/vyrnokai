# VYRNOK Instrument owner preview

Static HTML, CSS and JavaScript. No package installation or build is required.

## Local review

Work in the Instrument checkout. Serve only runtime files in a separate directory. The following Linux commands create an isolated folder under the ignored test-results directory and start a loopback server. Keep its terminal open. Use Ctrl+C to stop it.

```sh
node --check examples.js
node --check site.js
node --check vyrnok-email.mjs
node --check tests/preview.cjs
mkdir -p test-results
preview_dir=$(mktemp -d "$PWD/test-results/preview.XXXXXXXX")
echo "$preview_dir"
cp --parents index.html style.css site.js examples.js vyrnok-email.mjs assets/instrument-*.svg assets/dial-base.webp assets/*.woff assets/*.woff2 assets/*-LICENSE.txt "$preview_dir/"
python3 -m http.server 8018 --bind 127.0.0.1 --directory "$preview_dir"
```

Open [the local preview](http://127.0.0.1:8018/). Refresh the copied files after edits before repeating the tests. Serve `vyrnok-email.mjs` with a JavaScript MIME type.

## Browser checks

From the project root in a second terminal, run `node tests/preview.cjs http://127.0.0.1:8018/`. This optional check uses Node 22, Playwright and matching Chromium and Firefox binaries. Set `NODE_PATH` to the installed test node_modules directory and optionally set `CHROMIUM_PATH` and `FIREFOX_PATH` to the executables. The script uses fictional text to check clipboard behaviour, replacing clipboard contents. It checks the generated email URL without invoking a mail handler.

The test compares the served files with the working tree and exercises both browsers at 320, 390, 768, 1024 and 1440 CSS pixels. It covers initial load, reload, section navigation, manual and timed dial operation, reduced motion, support and document examples, project buttons, validation, editing, copying and draft URL encoding.

## Design and runtime files

- `index.html` contains the Instrument hero, a single three-position workflow, page sections, preview metadata, FAQ and native brief dialog.
- `style.css` uses the supplied Instrument palette, local Manrope and Inter fonts, responsive grids and reduced motion rules.
- `examples.js` contains the three dial stages, two independent fictional examples, solutions and industries. Load it before `site.js`. The same names populate planner options and service presets.
- `assets/instrument-wordmark.svg` comes from the Instrument concept. The stationary `assets/dial-base.webp` comes from the Motion reference. The canvas draws the arc, needle and tick over it. The favicon uses the existing symbol with Instrument colours. Keep the original logo and archived artwork in the source tree and include the font licences with the runtime fonts.
- `vyrnok-email.mjs` supplies the editable `mailto:` link. The optional dynamic import lets the planner and Copy action work independently if email support fails.

## What the preview does

All examples are scripted with fictional data. No business systems are connected. The planner validates industry, service and a short description. It generates an editable local brief and selects it for manual copying if clipboard access fails. Closing the dialog clears its answers. Open email draft prepares a local `mailto:` link for `vyrnokai@gmail.com`. The visitor reviews and sends the message in their email app. Blank or oversized briefs have no email link. Copy remains available. The site has no submission endpoint, storage or analytics.

The lead workflow runs only on demand. Selecting a step stops playback. Switching to another tab pauses a running example. The additional customer support and document examples have independent next and reset controls.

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
- Keep the robots meta tag on previews. After ownership of the planned domain is verified, set the production canonical and `og:url` to the confirmed HTTPS origin and base path. Prepare an approved 1200 × 630 Instrument sharing image with descriptive alt text before setting an absolute `og:image`. Check social previews and redirects.
- Obtain final public launch approval before publishing or enabling discovery. Remove the preview robots meta tag only for approved production. Recheck indexing headers, browser behaviour, accessibility and mobile Lighthouse scores on the final host.
