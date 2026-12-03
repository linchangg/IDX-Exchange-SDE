const express = require('express');
const pool = require('../database');

const router = express.Router();
const maxListingIdLength = 50;
const allowedParameters = new Set([
	'city', 'zipcode', 'minPrice', 'maxPrice', 'beds', 'baths', 'limit', 'offset', 'sortBy', 'sortOrder'
]);
const sortColumns = new Set(['L_SystemPrice', 'OnMarketDate', 'LM_Int2_3', 'L_Keyword2']);
const sortOrders = new Set(['ASC', 'DESC']);

router.param('id', (req, res, next, id) => {
	if (!/^[A-Za-z0-9_-]+$/.test(id) || id.length > maxListingIdLength) {
		return res.status(400).json({
			error: `Listing ID must contain only letters, numbers, hyphens, or underscores and be at most ${maxListingIdLength} characters`
		});
	}
	next();
});

function parseInteger(value, name, { min = 0, max = 2147483647 } = {}) {
	if (typeof value !== 'string' || !/^\d+$/.test(value)) {
		throw new Error(`${name} must be a whole number between ${min} and ${max}`);
	}
	const number = Number(value);
	if (!Number.isSafeInteger(number) || number < min || number > max) {
		throw new Error(`${name} must be a whole number between ${min} and ${max}`);
	}
	return number;
}

function parseText(value, name, maxLength) {
	if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) {
		throw new Error(`${name} must be a non-empty string of at most ${maxLength} characters`);
	}
	return value.trim();
}

router.get('/:id/openhouses', async (req, res) => {
	const { id } = req.params;

	try {
		const [propertyRows] = await pool.query(
			'SELECT L_ListingID FROM rets_property WHERE L_ListingID = ? LIMIT 1',
			[id]
		);
		if (propertyRows.length === 0) {
			return res.status(404).json({ error: `Property not found for listing ID ${id}` });
		}

		const [openHouseRows] = await pool.query(
			`SELECT all_data
			FROM rets_openhouse
			WHERE L_ListingID = ?
			ORDER BY OpenHouseDate ASC, OH_StartTime ASC`,
			[id]
		);
		res.status(200).json(openHouseRows.map((row) => row.all_data));
	} catch (_error) {
		res.status(500).json({ error: 'Unable to fetch open houses' });
	}
});

router.get('/:id', async (req, res) => {
	try {
		const [propertyRows] = await pool.query(
			'SELECT * FROM rets_property WHERE L_ListingID = ? LIMIT 1',
			[req.params.id]
		);
		if (propertyRows.length === 0) {
			return res.status(404).json({ error: `Property not found for listing ID ${req.params.id}` });
		}
		res.status(200).json(propertyRows[0]);
	} catch (_error) {
		res.status(500).json({ error: 'Unable to fetch property' });
	}
});

router.get('/', async (req, res) => {
	let limit;
	let offset;
	let filters;
	let sortBy;
	let sortOrder;
	try {
		for (const name of Object.keys(req.query)) {
			if (!allowedParameters.has(name)) throw new Error(`Unknown query parameter: ${name}`);
		}

		limit = req.query.limit === undefined ? 20 : parseInteger(req.query.limit, 'limit', { min: 1, max: 100 });
		offset = req.query.offset === undefined ? 0 : parseInteger(req.query.offset, 'offset');
		sortBy = req.query.sortBy;
		sortOrder = req.query.sortOrder === undefined ? 'ASC' : req.query.sortOrder;
		if (sortBy !== undefined && !sortColumns.has(sortBy)) {
			throw new Error('sortBy must be one of L_SystemPrice, OnMarketDate, LM_Int2_3, or L_Keyword2');
		}
		if (!sortOrders.has(sortOrder)) {
			throw new Error('sortOrder must be ASC or DESC');
		}
		if (sortBy === undefined && req.query.sortOrder !== undefined) {
			throw new Error('sortOrder requires sortBy');
		}
		filters = [];

		if (req.query.city !== undefined) {
			filters.push(['L_City = ?', parseText(req.query.city, 'city', 50)]);
		}
		if (req.query.zipcode !== undefined) {
			filters.push(['L_Zip = ?', parseText(req.query.zipcode, 'zipcode', 20)]);
		}
		if (req.query.minPrice !== undefined) {
			filters.push(['L_SystemPrice >= ?', parseInteger(req.query.minPrice, 'minPrice')]);
		}
		if (req.query.maxPrice !== undefined) {
			filters.push(['L_SystemPrice <= ?', parseInteger(req.query.maxPrice, 'maxPrice')]);
		}
		if (req.query.beds !== undefined) {
			filters.push(['L_Keyword2 >= ?', parseInteger(req.query.beds, 'beds')]);
		}
		if (req.query.baths !== undefined) {
			if (typeof req.query.baths !== 'string' || !/^\d+(?:\.\d)?$/.test(req.query.baths)) {
				throw new Error('baths must be a non-negative number with at most one decimal place');
			}
			const baths = Number(req.query.baths);
			if (baths > 999.9) throw new Error('baths must be between 0 and 999.9');
			filters.push(['LM_Dec_3 >= ?', baths]);
		}

		const minPrice = req.query.minPrice === undefined ? undefined : Number(req.query.minPrice);
		const maxPrice = req.query.maxPrice === undefined ? undefined : Number(req.query.maxPrice);
		if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
			throw new Error('minPrice must be less than or equal to maxPrice');
		}
	} catch (error) {
		return res.status(400).json({ error: error.message });
	}

	const where = filters.length ? ` WHERE ${filters.map(([clause]) => clause).join(' AND ')}` : '';
	const filterValues = filters.map(([, value]) => value);
	const orderBy = sortBy ? `${sortBy} ${sortOrder}, id ASC` : 'id ASC';

	try {
		const [countRows, resultRows] = await Promise.all([
			pool.query(`SELECT COUNT(*) AS total FROM rets_property${where}`, filterValues),
			pool.query(`SELECT * FROM rets_property${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`, [...filterValues, limit, offset])
		]);
		const total = countRows[0][0].total;
		const results = resultRows[0];
		res.status(200).json({ total, limit, offset, results });
	} catch (_error) {
		res.status(500).json({ error: 'Unable to fetch properties' });
	}
});

module.exports = router;