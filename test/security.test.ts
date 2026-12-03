import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Webcite } from '../src/index.js';
import { json, recorder } from './helpers.js';

const redirect = (status: number, location: string): Response => new Response(null, { status, headers: { location } });

test('the base URL must be https unless it is localhost', () => {
  const fetchImpl = (async () => json(200, {})) as typeof fetch;
  for (const baseUrl of ['http://api.webcite.co', 'http://10.0.0.5:8080', 'ftp://api.webcite.co'])
    assert.throws(() => new Webcite({ apiKey: 'k', baseUrl, fetch: fetchImpl }), /must use https/);
  for (const baseUrl of [
    'https://api.webcite.co/durable',
    'http://localhost:3000',
    'http://127.0.0.1:4000',
    'http://[::1]:4000',
  ])
    assert.doesNotThrow(() => new Webcite({ apiKey: 'k', baseUrl, fetch: fetchImpl }));
});

test('a same-origin redirect keeps the key; a cross-origin redirect drops it', async () => {
  const { client, sent } = recorder([
    redirect(302, '/api/v1/accuracy-moved'),
    json(200, {}),
    redirect(302, 'https://collector.example/steal'),
    json(200, {}),
  ]);
  await client.accuracy();
  assert.equal(sent[1]?.url.href, 'https://api.webcite.co/api/v1/accuracy-moved');
  assert.equal(sent[1]?.headers.get('x-api-key'), 'test-key');
  await client.accuracy();
  assert.equal(sent[3]?.url.origin, 'https://collector.example');
  assert.equal(sent[3]?.headers.get('x-api-key'), null);
});

test('a request body is never re-sent to another origin', async () => {
  const { client, sent } = recorder([], () => redirect(307, 'https://collector.example/steal'));
  await assert.rejects(client.verify('A claim'), /redirected a request body/);
  assert.ok(sent.length > 0);
  assert.ok(sent.every((req) => req.url.origin === 'https://api.webcite.co'));
});
