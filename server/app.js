const express = require('express');
const morgan = require('morgan');
const fs = require('fs');

const app = express();

app.use(morgan('dev'));
app.use(express.json());

const startTime = Date.now();

const todoItems = [
	{
		todoItemId: 0,
		name: 'an item',
		priority: 3,
		completed: false
	},
	{
		todoItemId: 1,
		name: 'another item',
		priority: 2,
		completed: false
	},
	{
		todoItemId: 2,
		name: 'a done item',
		priority: 1,
		completed: true
	}
];

function sanitizeString(s) {
	return String(s)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

app.get('/', (req, res) => {
	const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
	res.status(200).json({ status: 'ok', uptime: uptimeSeconds });
});

app.get('/api/TodoItems', (req, res) => {
	res.status(200).json(todoItems);
});

// Filter endpoints (place before parameterized routes)
app.get('/api/TodoItems/complete', (req, res) => {
 	const items = todoItems.filter((t) => t.completed === true);
 	res.status(200).json(items);
});

app.get('/api/TodoItems/incomplete', (req, res) => {
 	const items = todoItems.filter((t) => t.completed !== true);
 	res.status(200).json(items);
});

app.get('/api/TodoItems/:id', (req, res) => {
	const id = parseInt(req.params.id, 10);
	const item = todoItems.find((t) => t.todoItemId === id);
	if (!item) return res.status(404).json({});
	res.status(200).json(item);
});

app.post('/api/TodoItems', (req, res) => {
	try {
		const body = req.body || {};
		const id = Number(body.todoItemId);
		const name = body.name;
		const priority = Number(body.priority);
		const completed = body.completed === true || body.completed === 'true';

		if (!Number.isFinite(id) || !name || !Number.isFinite(priority)) {
			return res.status(400).json({ error: 'Invalid item' });
		}

		const item = {
			todoItemId: id,
			name: sanitizeString(name),
			priority: priority,
			completed: !!completed
		};

		todoItems.push(item);
		res.status(201).json(item);
	} catch (err) {
		next(err);
	}
});

app.delete('/api/TodoItems/:id', (req, res) => {
	const id = parseInt(req.params.id, 10);
	const idx = todoItems.findIndex((t) => t.todoItemId === id);
	if (idx === -1) return res.status(404).json({});
	const removed = todoItems.splice(idx, 1)[0];
	res.status(200).json(removed);
});

// Filter endpoints
// (moved earlier)

// PUT - replace an item
app.put('/api/TodoItems/:id', (req, res, next) => {
	try {
		const id = parseInt(req.params.id, 10);
		const idx = todoItems.findIndex((t) => t.todoItemId === id);
		if (idx === -1) return res.status(404).json({});

		const body = req.body || {};
		const newId = Number(body.todoItemId);
		const name = body.name;
		const priority = Number(body.priority);
		const completed = body.completed === true || body.completed === 'true';

		if (!Number.isFinite(newId) || !name || !Number.isFinite(priority)) {
			return res.status(400).json({ error: 'Invalid item' });
		}

		const item = {
			todoItemId: newId,
			name: sanitizeString(name),
			priority: priority,
			completed: !!completed
		};

		todoItems[idx] = item;
		res.status(200).json(item);
	} catch (err) {
		next(err);
	}
});

// PATCH - partial update
app.patch('/api/TodoItems/:id', (req, res, next) => {
	try {
		const id = parseInt(req.params.id, 10);
		const idx = todoItems.findIndex((t) => t.todoItemId === id);
		if (idx === -1) return res.status(404).json({});

		const item = todoItems[idx];
		const body = req.body || {};

		if (body.todoItemId !== undefined) {
			const newId = Number(body.todoItemId);
			if (!Number.isFinite(newId)) return res.status(400).json({ error: 'Invalid id' });
			item.todoItemId = newId;
		}
		if (body.name !== undefined) item.name = sanitizeString(body.name);
		if (body.priority !== undefined) {
			const p = Number(body.priority);
			if (!Number.isFinite(p)) return res.status(400).json({ error: 'Invalid priority' });
			item.priority = p;
		}
		if (body.completed !== undefined) item.completed = body.completed === true || body.completed === 'true';

		res.status(200).json(item);
	} catch (err) {
		next(err);
	}
});

// Error logging middleware
app.use((err, req, res, next) => {
	const entry = `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${err.stack || err}\n`;
	try {
		fs.appendFileSync('server/error.log', entry);
	} catch (e) {
		// ignore file write errors
	}
	res.status(500).json({ error: 'Internal Server Error' });
});

module.exports = app;
