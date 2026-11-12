const express = require('express');
const pool = require('./database');
const propertiesRouter = require('./routes/properties');

const app = express();

app.use((req, res, next) => {
	const startedAt = process.hrtime.bigint();
	res.once('finish', () => {
		const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
		console.log(JSON.stringify({
			method: req.method,
			url: req.originalUrl,
			statusCode: res.statusCode,
			durationMs: Number(durationMs.toFixed(2))
		}));
	});
	next();
});

app.use('/api/properties', propertiesRouter);

app.get('/api/health', async (_req, res) => {
	try {
		await pool.query('SELECT 1');
		res.status(200).json({ status: 'ok', database: 'connected' });
	} catch (_error) {
		res.status(503).json({ status: 'error', database: 'disconnected' });
	}
});

if (require.main === module) {
	const port = Number(process.env.PORT) || 5000;
	app.listen(port, () => {
		console.log(`IDX backend listening on port ${port}`);
	});
}

module.exports = app;
