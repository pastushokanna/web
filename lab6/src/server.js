require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const db = require('./db');
const {
    isValidHttpUrl,
    isValidAlias,
    generateShortCode,
} = require('./shortenerUtils');

const app = express();
const port = Number(process.env.PORT || 8080);

app.use(express.json());

const openApiPath = path.join(__dirname, '..', 'openapi.yaml');
const swaggerDocument = YAML.parse(fs.readFileSync(openApiPath, 'utf8'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get('/health', async (req, res) => {
	await db.one('SELECT 1 AS ok');
	res.status(200).json({ status: 'ok', db: 'connected' });
});

app.post('/api/links', async (req, res, next) => {
    try {
        const { url, alias } = req.body || {};

        if (!isValidHttpUrl(url)) {
            return res.status(400).json({ error: 'Invalid URL. Must start with http:// or https://' });
        }

        const cleanUrl = url.trim();
        let code;

        if (alias !== undefined && alias !== null && String(alias).trim() !== '') {
            const cleanAlias = String(alias).trim();
            if (!isValidAlias(cleanAlias)) {
                return res.status(400).json({
                    error: 'Invalid alias. Use 2-32 characters: letters, numbers, _ or -',
                });
            }

            const existing = await db.oneOrNone(
                'SELECT id FROM links WHERE code = $1',
                [cleanAlias]
            );
            if (existing) {
                return res.status(409).json({ error: 'Alias already exists' });
            }

            code = cleanAlias;
        } else {
            for (let attempt = 0; attempt < 5; attempt += 1) {
                const candidate = generateShortCode(7);
                const existing = await db.oneOrNone(
                    'SELECT id FROM links WHERE code = $1',
                    [candidate]
                );
                if (!existing) {
                    code = candidate;
                    break;
                }
            }

            if (!code) {
                return res.status(500).json({ error: 'Failed to generate unique code' });
            }
        }

        const created = await db.one(
            `INSERT INTO links (code, target_url)
       VALUES ($1, $2)
       RETURNING id, code, target_url, clicks, created_at`,
            [code, cleanUrl]
        );

        return res.status(201).json(created);
    } catch (err) {
        if (err && err.code === '23505') {
            return res.status(409).json({ error: 'Alias already exists' });
        }
        return next(err);
    }
});

app.get('/api/links', async (req, res, next) => {
    try {
        const links = await db.any(
            `SELECT id, code, target_url, clicks, created_at
       FROM links
       ORDER BY id DESC`
        );
        return res.status(200).json(links);
    } catch (err) {
        return next(err);
    }
});

app.get('/api/links/:code', async (req, res, next) => {
    try {
        const { code } = req.params;
        const link = await db.oneOrNone(
            `SELECT id, code, target_url, clicks, created_at
       FROM links
       WHERE code = $1`,
            [code]
        );

        if (!link) {
            return res.status(404).json({ error: 'Short link not found' });
        }

        return res.status(200).json(link);
    } catch (err) {
        return next(err);
    }
});

app.patch('/api/links/:code', async (req, res, next) => {
    try {
        const { code } = req.params;
        const { url } = req.body || {};

        if (!isValidHttpUrl(url)) {
            return res.status(400).json({ error: 'Invalid URL. Must start with http:// or https://' });
        }

        const updated = await db.oneOrNone(
            `UPDATE links
       SET target_url = $1
       WHERE code = $2
       RETURNING id, code, target_url, clicks, created_at`,
            [url.trim(), code]
        );

        if (!updated) {
            return res.status(404).json({ error: 'Short link not found' });
        }

        return res.status(200).json(updated);
    } catch (err) {
        return next(err);
    }
});

app.delete('/api/links/:code', async (req, res, next) => {
    try {
        const { code } = req.params;
        const deleted = await db.oneOrNone(
            `DELETE FROM links
       WHERE code = $1
       RETURNING id`,
            [code]
        );

        if (!deleted) {
            return res.status(404).json({ error: 'Short link not found' });
        }

        return res.status(204).send();
    } catch (err) {
        return next(err);
    }
});

app.get('/:code', async (req, res, next) => {
    try {
        const { code } = req.params;
        const updated = await db.oneOrNone(
            `UPDATE links
       SET clicks = clicks + 1
       WHERE code = $1
       RETURNING target_url`,
            [code]
        );

        if (!updated) {
            return res.status(404).json({ error: 'Short link not found' });
        }

        return res.redirect(302, updated.target_url);
    } catch (err) {
        return next(err);
    }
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