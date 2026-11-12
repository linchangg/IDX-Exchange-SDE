const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const app = require('../index');
const pool = require('../database');

let server;
let baseUrl;
let originalQuery;
let originalLog;
let logs;

beforeEach(async () => {
	originalQuery = pool.query;
	originalLog = console.log;
	logs = [];
	console.log = (line) => logs.push(JSON.parse(line));
	server = app.listen(0);
	await new Promise((resolve) => server.once('listening', resolve));
	baseUrl = `http://127.0.0.1:${server.address().port}/api/properties`;
});

afterEach(async () => {
	pool.query = originalQuery;
	console.log = originalLog;
	await new Promise((resolve, reject) => {
		server.close((error) => error ? reject(error) : resolve());
	});
});

test('GET /:id returns the full property and a helpful 404 for unknown IDs', async () => {
	const property = { L_ListingID: 'abc-123', L_City: 'Example' };
	pool.query = async () => [[property]];

	const found = await fetch(`${baseUrl}/abc-123`);
	assert.equal(found.status, 200);
	assert.deepEqual(await found.json(), property);

	pool.query = async () => [[]];
	const missing = await fetch(`${baseUrl}/unknown`);
	assert.equal(missing.status, 404);
	assert.match((await missing.json()).error, /Property not found/);
});

test('GET /:id returns 500 when the property query fails', async () => {
	pool.query = async () => {
		throw new Error('database failure');
	};

	const response = await fetch(`${baseUrl}/abc-123`);
	assert.equal(response.status, 500);
	assert.deepEqual(await response.json(), { error: 'Unable to fetch property' });
});

test('both ID routes return 400 for malformed and oversized listing IDs', async () => {
	let queryCount = 0;
	pool.query = async () => {
		queryCount += 1;
		return [[]];
	};

	for (const suffix of ['', '/openhouses']) {
		const malformed = await fetch(`${baseUrl}/bad%21id${suffix}`);
		assert.equal(malformed.status, 400);
		const oversized = await fetch(`${baseUrl}/${'a'.repeat(51)}${suffix}`);
		assert.equal(oversized.status, 400);
	}
	assert.equal(queryCount, 0);
});

test('GET /:id/openhouses verifies the property and returns ordered event data', async () => {
	const events = [{ date: '2026-05-02', start: '10:00' }, { date: '2026-05-02', start: '11:00' }];
	const calls = [];
	pool.query = async (sql, params) => {
		calls.push({ sql, params });
		return calls.length === 1
			? [[{ L_ListingID: 'abc-123' }]]
			: [events.map((event) => ({ all_data: event }))];
	};

	const response = await fetch(`${baseUrl}/abc-123/openhouses`);
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), events);
	assert.deepEqual(calls.map((call) => call.params), [['abc-123'], ['abc-123']]);
	assert.match(calls[1].sql, /SELECT all_data/);
	assert.match(calls[1].sql, /ORDER BY OpenHouseDate ASC, OH_StartTime ASC/);
});

test('GET /:id/openhouses returns an empty array when there are no events', async () => {
	let queryCount = 0;
	pool.query = async () => {
		queryCount += 1;
		return queryCount === 1 ? [[{ L_ListingID: 'abc-123' }]] : [[]];
	};

	const response = await fetch(`${baseUrl}/abc-123/openhouses`);
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), []);
});

test('GET /:id/openhouses handles missing properties and database errors', async () => {
	pool.query = async () => [[]];
	const missing = await fetch(`${baseUrl}/unknown/openhouses`);
	assert.equal(missing.status, 404);

	pool.query = async () => {
		throw new Error('database failure');
	};
	const failed = await fetch(`${baseUrl}/abc-123/openhouses`);
	assert.equal(failed.status, 500);
	assert.deepEqual(await failed.json(), { error: 'Unable to fetch open houses' });
});

test('requests log method, URL, status code, and duration', async () => {
	pool.query = async () => [[{ L_ListingID: 'abc-123' }]];
	const response = await fetch(`${baseUrl}/abc-123`);
	assert.equal(response.status, 200);

	assert.equal(logs.length, 1);
	assert.deepEqual(logs[0], {
		method: 'GET',
		url: '/api/properties/abc-123',
		statusCode: 200,
		durationMs: logs[0].durationMs
	});
	assert.equal(typeof logs[0].durationMs, 'number');
	assert.ok(logs[0].durationMs >= 0);
});
