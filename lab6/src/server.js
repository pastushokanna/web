require('dotenv').config();
const express = require('express');
const db = require('./db');

const app = express();
const port = Number(process.env.PORT || 8080);

app.use(express.json());

app.get('/health', async (req, res) => {
	await db.one('SELECT 1 AS ok');
	res.status(200).json({ status: 'ok', db: 'connected' });
});

app.use((req, res) => {
	res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
	console.error(err);
	res.status(500).json({ error: 'Server error' });
});

app.listen(port, () => {
	console.log(`Server listening on http://localhost:${port}`);
});