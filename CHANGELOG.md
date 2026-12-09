# Changelog

All notable changes to this package are recorded here. The project follows
[semantic versioning](https://semver.org/).

## 0.1.3 (2026-12-09)

- README: read a PDF page by page; check the numbers in a document.

## 0.1.2 (2026-12-08)

- The `Citation` type declares the optional `deep_link` field that verify responses return
  when the API could bind the passage to the page it read, so reading `citation.deep_link`
  needs no cast. Types only; a response without the field is unchanged.
- The README recipe for checking one page and linking to the passage reads `deep_link` from
  the verify citation first, and calls `sourcePreview` only when the citation has none.

## 0.1.1

Package listing and README, plus the security fixes from the 2026-12-03 audit, which were
merged after 0.1.0 was published.

- The package description, keywords and homepage describe Webcite in the same words as
  [webcite.co](https://webcite.co).
- The README opens with what Webcite is, the install line, a first call, current plan prices
  and who makes Webcite. The ParseBench 2 sentence matches the site.
- `llms.txt` carries the same description and maker paragraph.
- README fixes from the 8 December 2026 agent docs tests: the first paragraph says Webcite is
  not the WebCite archive and names `WEBCITE_API_KEY`; a recipe checks one page and links to
  the passage, with a note on the verdict when `source_urls` is set; the parse example prints
  each unit's page and text; the local MCP server command is named.
- The `Citation` type declares the optional `passage` field (`text`, `sha256`) that verify
  responses already return, so reading `citation.passage?.text` needs no cast. Types only.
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
