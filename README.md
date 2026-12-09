# Webcite TypeScript SDK and CLI

Webcite ([webcite.co](https://webcite.co)) reads documents, checks every claim against sources, and cites the exact evidence. It turns PDFs, scans, spreadsheets and office files into Markdown with page and cell positions, binds each citation to the quoted passage, and checks figures and numbers. This package is the official TypeScript client and command line tool for the [Webcite API](https://webcite.co/api-docs). Webcite (webcite.co) is an API and MCP server, not the WebCite archive at webcitation.org. The API key is read from the `WEBCITE_API_KEY` environment variable.

```bash
npm install webcite
```

Node 18 or newer, Deno, Bun, browsers and edge runtimes (it uses the global `fetch`). ESM and
CommonJS builds with type declarations. One runtime dependency, `undici`, loaded only under
Node to allow requests longer than Node's default 300-second limit.

## First call

```ts
import { Webcite } from 'webcite';

const client = new Webcite(); // reads WEBCITE_API_KEY
const result = await client.verify('The Great Wall of China is visible from the Moon with the naked eye.');
const group = result.claim_groups?.[0];
console.log(group?.verdict?.result, result.usage?.credits);
for (const citation of group?.citations?.slice(0, 1) ?? []) {
  console.log(citation.stance, citation.url);
}
```

Recorded output (from the saved response at
[webcite.co/samples/claim-great-wall.json](https://webcite.co/samples/claim-great-wall.json),
recorded from the API on 24 November 2026):

```text
contradicted 4
contradicts https://www.nasa.gov/image-article/great-wall/
```

A verification costs 4 credits with the default stance and verdict. Pricing: the Free plan is $0 with 100 credits, renewing every 30 days while credits remain. Builder is $20 per month with 500 credits per month and $0.04 per additional credit. See [webcite.co/pricing](https://webcite.co/pricing).

In the [citation-resolves benchmark](https://webcite.co/benchmarks/citation-resolves), four AI models with web search wrote short reports carrying 1,266 citations on 7 December 2026: 1,004 opened as readable text, 4 were dead links, and 441 opened on a page that stated every fact in the sentence it was cited for.

In its own full run, Webcite scored 91.74 overall on [ParseBench 2](https://webcite.co/benchmarks), the public document parsing benchmark.

## Read a PDF page by page

`uploadUrl` stores a public PDF for 0 credits and `extract` returns one unit per page, with the page number in `provenance.page` and the page's text as Markdown in `text`.

```ts
import { Webcite } from 'webcite';

const client = new Webcite(); // reads WEBCITE_API_KEY
const { data } = await client.uploadUrl('https://webcite.co/samples/number-checks/D04.pdf');
const doc = await client.extract({ asset_id: data.asset_id, mode: 'lite' });
console.log(doc.state, doc.usage?.pages);
for (const unit of doc.units ?? []) {
  console.log(unit.provenance?.page, unit.text?.split('\n')[0].slice(0, 60));
}
```

Output of a run against the API on 9 December 2026: the state and page count, then each page's number and first line.

```text
complete 3
1 # Halvering Payroll Systems: board pack summary
2 ## 5. Revenue by region
3 The FY2026 budget is revenue of $37.9m and EBITDA of $8.3m,
```

The first read of this file cost 0.1531 credits in lite mode, and a repeat read within 24 hours is free. The [extraction guide](https://webcite.co/api-docs/extraction) shows the same call with curl and with the Python standard library. Lite, the mode used here, scored 88.75 overall on [ParseBench 2](https://webcite.co/benchmarks) in Webcite's own run.

## Check the numbers in a document

`analyzeDocument` reads every figure in the file and recomputes column totals, shares and growth rates from the document's own figures. This continues the example above and costs 3 credits.

```ts
const report = await client.analyzeDocument(data.asset_id);
const checks = report.checks as Array<Record<string, unknown>>;
console.log((report.figures as unknown[]).length, checks.length);
for (const check of checks) {
  if (check.outcome === 'mismatch') {
    console.log(check.kind, check.subject);
    console.log('printed', check.printed, 'computed', check.computed);
  }
}
```

Output of the same run:

```text
127 28
growth_rate Core payroll revenue grew by 18.7% from $7.2m to $7.9m.
printed 18.7 computed 9.7
```

The board pack says core payroll revenue grew by 18.7% from $7.2m to $7.9m, and those two figures give 9.7%. On the [number-check benchmark](https://webcite.co/benchmarks/number-checks), a published set of 40 PDFs with 45 planted errors, this endpoint flagged 3 of 45 on 7 December 2026 and 45 of 45 on 8 December, after a fix. Webcite wrote the documents and wrote the checks after seeing them, and the PDFs, answer key and scoring script are public.

## Who makes Webcite

Webcite is built by StrategyConnect (StrategyConnect FZCO, Dubai). Marvin and Webcite are both products of StrategyConnect. [Marvin](https://consultmarvin.com) is the team's strategy agent harness. Webcite is the evidence layer.

## Check one page and link to the passage

To check one page and link to the passage: call verify with `source_urls: [url]`, read the citation whose `url` matches and its `stance`, and read `deep_link` on the citation when present. That is one call: `passage.text` is the passage and `deep_link` opens the page at it. The API returns `deep_link` only when it bound the passage to the page it read, so a citation can lack it. Otherwise pass the citation's `passage.text` (or `snippet`) and `url` to `sourcePreview`, and print its `deep_link` when `binding.method` is `exact` or `normalized`; failing that, print the page URL and `binding.matched_text`.

```ts
import { Webcite } from "webcite";

const client = new Webcite(); // reads WEBCITE_API_KEY
const url = "https://en.wikipedia.org/wiki/Apollo_11";
const result = await client.verify(
  "Armstrong and Aldrin landed in the Sea of Tranquility on July 20 at 20:17 UTC.",
  { source_urls: [url] },
);
for (const group of result.claim_groups ?? []) {
  for (const citation of group.citations ?? []) {
    if (citation.url !== url) continue;
    console.log(citation.stance, citation.passage?.text ?? citation.snippet);
    if (citation.deep_link) {
      console.log(citation.deep_link);
      continue;
    }
    const preview = await client.sourcePreview({ url, quote: citation.passage?.text ?? citation.snippet });
    const binding = preview.binding as { method?: string };
    const found = binding.method === "exact" || binding.method === "normalized";
    console.log(found ? preview.deep_link : url);
  }
}
```

When you pass `source_urls`, `verdict.result` still measures independent corroboration, so one supporting page can return `partially_supported`. To answer whether that page supports the claim, read the citation's `stance`.

## Parse a document

```ts
import { readFile } from 'node:fs/promises';
import { Webcite } from 'webcite';

const client = new Webcite();
const bytes = new Uint8Array(await readFile('irs-form-w9-page-1.pdf'));
const { data } = await client.upload(bytes, { filename: 'irs-form-w9-page-1.pdf' });
const doc = await client.extract({ asset_id: data.asset_id });
console.log(doc.state, doc.usage?.credits);
console.log(doc.markdown?.split('\n')[0]);
```

Recorded output (saved response at
[webcite.co/samples/doc-irs-w9.json](https://webcite.co/samples/doc-irs-w9.json)):

```text
complete 0.4966
Form **W-9**
```

Uploading is free. Extraction is charged per page at cost. Check `state` before using
`markdown`: `complete: false` and `lost` name parts that were not recovered. The request stays
open until every page is read; there is no job to poll. `extractPages()` returns anchored
chunks for indexing and `extractFigures()` returns every recognised number with its source.

To print each unit's page and text:

```ts
for (const unit of doc.units ?? []) console.log(unit.provenance?.page, unit.text);
```

Local MCP server for files on disk: `npx -y webcite-mcp-server` (reads `WEBCITE_API_KEY`).

## Check quotes against sources

```ts
const sec = 'https://www.sec.gov/Archives/edgar/data/320193/000032019324000123/aapl-20240928.htm';
const results = await client.verifyBatch([
  { id: 'q1', quote: 'Total net sales 391,035', url: sec },
  { id: 'q2', quote: 'Revenue was $12 million.', asset_id: data.asset_id, page: 1 },
]);
```

## Search sources and preview evidence

```ts
const found = await client.search('Apple total net sales fiscal 2024', { limit: 5 });
const preview = await client.sourcePreview({ url: found.citations?.[0]?.url, quote: 'Total net sales' });
```

## Stream a verification

```ts
for await (const event of client.verifyStream('The Eiffel Tower is 330 meters tall')) {
  console.log((event.data as { type?: string }).type);
}
```

The iterator throws `IncompleteStreamError` (with the events received so far) if the stream
ends without a `result` and a later `done` event, or reports `error`.

## Ask a question over a document

```ts
const job = await client.ask('What was revenue in FY2025?', doc.markdown ?? '');
const answer = await client.waitForAsk(job.id); // polls GET /api/v1/ask/{id}
```

`waitForAsk` stops on `done` or `failed`. After `maxWaitMs` (10 minutes by default) it resolves
with the latest job view instead of throwing, so you can keep polling.

## Credits

```ts
console.log((await client.balance()).credits?.remaining); // free
```

## Command line

```bash
npx webcite login                      # opens the API keys page and stores a pasted key
npx webcite verify "The Eiffel Tower is 330 meters tall"
npx webcite extract report.pdf > report.md
npx webcite search "Apple total net sales fiscal 2024" --limit 5
npx webcite balance
```

Every command accepts `--json` for the full API response and `--api-url` for a self-hosted
deployment. `extract` prints Markdown to stdout and the state and charge to stderr. Exit codes:
0 success, 1 API error, 2 usage error or missing key.

`webcite login` does not use a browser sign-in flow: the Webcite authorization server does not
offer device authorization. It opens https://webcite.co/api-keys, asks for the key with hidden
input, checks it with a free balance call and saves it to `~/.config/webcite/credentials.json`
(mode 600; `%APPDATA%\webcite` on Windows; `WEBCITE_CONFIG_DIR` overrides). In a
non-interactive shell it reads the key from stdin: `webcite login < key.txt`. `WEBCITE_API_KEY`
takes precedence over the stored key.

## Authentication

Create a key on the [API Keys page](https://webcite.co/api-keys) (sign-in required) and set it
as `WEBCITE_API_KEY`, or pass `new Webcite({ apiKey })`. The key is sent in the `x-api-key`
header. Keep it on your server; never put it in frontend code, a public repository or a chat
with an AI agent.

## Self-hosted deployments

Set `WEBCITE_API_URL` or pass `baseUrl`:

```ts
const client = new Webcite({ baseUrl: 'https://webcite.internal.example.com' });
```

The default is `https://api.webcite.co`. A key works only against the environment that issued it. The base URL must use `https://`; plain `http://` is accepted only for localhost. The client follows redirects itself: it drops the API key when a redirect leaves the API origin and does not re-send a request body there.

## Errors

Every error is a `WebciteError` with `status`, `code`, `message` (the server's text followed by
the next step), `nextStep`, `docUrl` and `retryAfter`.

| Error | When |
| --- | --- |
| `AuthenticationError` | 401, or no key. `nextStep` points to the API keys page. |
| `PermissionDeniedError` | 403. App keys cannot upload or extract. |
| `NotFoundError` | 404. The ID does not belong to this account. |
| `ConflictError` | 409. An Idempotency-Key was reused with a different payload. |
| `InsufficientCreditsError` | The balance is below the cost. Nothing was charged. |
| `RateLimitError` | 429. `retryAfter` is in seconds. |
| `ServerError` | 5xx. |
| `WebciteTimeoutError`, `WebciteConnectionError` | The request did not complete. |
| `IncompleteStreamError` | A stream ended without a result and `done`. |

```ts
import { InsufficientCreditsError } from 'webcite';

try {
  await client.verify('...');
} catch (error) {
  if (error instanceof InsufficientCreditsError) console.error(error.nextStep);
}
```

## Retries and timeouts

GET requests and `verify()` are retried up to twice on 429 and 5xx, with backoff that honours
`Retry-After`. `verify()` sends an `Idempotency-Key`, so a retry is not charged twice. Other
paid calls (extraction, batch, upload) are never repeated automatically; a timeout does not
prove the server did no work. The default timeout is 15 minutes, matching the extraction docs;
pass `timeout` (milliseconds) and `maxRetries` to change them, or `fetch` to supply your own.

The SDK sends no telemetry. Each request carries `x-webcite-surface: sdk-js` and a
`webcite-js/<version>` user agent, which Webcite stores as labels only.

## Use with agent frameworks

Short runnable examples are in [`examples/frameworks/`](examples/frameworks):

| Framework | File | How it connects |
|---|---|---|
| Vercel AI SDK | `vercel-ai-sdk-tools.ts` | [`webcite-ai-sdk`](https://github.com/strategyconnect/webcite-ai-sdk) tools |
| Vercel AI SDK | `vercel-ai-sdk-mcp.ts` | Hosted MCP server through `@ai-sdk/mcp` |

The MCP example lists the Webcite tools without calling a model when run with no arguments.
Python examples (LangChain, Haystack, CrewAI, Google ADK, OpenAI Agents SDK, Pydantic AI) are in
the [Python SDK](https://github.com/strategyconnect/webcite-python/tree/main/examples/frameworks).

## Links

- API documentation: https://webcite.co/api-docs (each page has a Markdown copy)
- OpenAPI: https://api.webcite.co/api/v1/openapi.json
- Errors and rate limits: https://webcite.co/api-docs/errors
- MCP server for AI agents: https://webcite.co/api-docs/mcp
- Python SDK: https://github.com/strategyconnect/webcite-python

## Development

```bash
npm install
npm run check   # biome, tsc, build, node:test; no network calls
```

MIT licensed.
