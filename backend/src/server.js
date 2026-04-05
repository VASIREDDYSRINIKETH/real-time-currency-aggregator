const express = require('express');
const cors = require('cors');
const currencyService = require('./services/currencyService');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/rates', async (req, res) => {
    const base = req.query.base || 'USD';
    try {
        const ratesData = await currencyService.getRates(base);
        res.json(ratesData);
    } catch (error) {
        // We shouldn't hit this often because getRates handles fallbacks and caching,
        // but just in case, we return a 500 without crashing the server.
        console.error('Unhandled error in /api/rates:', error.message);
        res.status(500).json({
            error: 'Failed to fetch rates',
            status: 'error',
            message: 'An unexpected server error occurred.'
        });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
