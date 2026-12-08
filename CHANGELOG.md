# Changelog

All notable changes to this package are recorded here. The project follows
[semantic versioning](https://semver.org/).

## 0.1.1

Package listing and README, plus the security fixes from the 2026-12-03 audit, which were
merged after 0.1.0 was published.

- The package description, keywords and homepage describe Webcite in the same words as
  [webcite.co](https://webcite.co).
- The README opens with what Webcite is, the install line, a first call, current plan prices
  and who makes Webcite. The ParseBench 2 sentence matches the site.
- `llms.txt` carries the same description and maker paragraph.
- `baseUrl` and `WEBCITE_API_URL` must use `https://`; plain `http://` is accepted only for
  localhost.
- The client follows redirects itself: it drops the API key when a redirect leaves the API
  origin and does not re-send a request body there.

## 0.1.0 (2026-11-25)

First version.

- `Webcite` client over the global `fetch` for every operation in the public OpenAPI document
  (28 operations) plus the credit balance route (29 methods in all). ESM and CommonJS builds.
- API key from `apiKey` or `WEBCITE_API_KEY`; base URL from `baseUrl` or `WEBCITE_API_URL`.
- Typed errors carrying the server's message, a next step and a documentation link.
- Retries with backoff for GET requests and keyed verifications on 429 and 5xx only.
- 15-minute default timeout for long extractions; `waitForAsk()` polling helper.
- Verification streaming that fails loudly when the stream ends without a result and `done`.
- `webcite` command line tool: `verify`, `extract`, `search`, `balance`, `login`.
- No telemetry.
