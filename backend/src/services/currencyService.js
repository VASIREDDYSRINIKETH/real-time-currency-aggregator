const axios = require('axios');

// In-memory cache
// Format: { 'USD': { data: {...}, timestamp: 123456789 } }
const cache = {};

// Cache duration: 1 hour in milliseconds
const CACHE_DURATION_MS = 60 * 60 * 1000;

class CurrencyService {
    async getRates(base = 'USD') {
        base = base.toUpperCase();
        
        let ratesData = {
            base: base,
            rates: null,
            source: '',
            status: 'error', // 'fresh', 'fallback', 'stale', 'error'
            timestamp: null
        };

        try {
            console.log(`[Primary API] Fetching from Exchangerate-API for base ${base}...`);
            // Primary API: Exchangerate-API (free endpoint, reliable but rate-limited)
            const response = await axios.get(`https://open.er-api.com/v6/latest/${base}`, {
                timeout: 3000 // 3 seconds timeout
            });
            
            if (response.data && response.data.result === 'success') {
                ratesData.rates = response.data.rates;
                ratesData.source = 'exchangerate-api';
                ratesData.status = 'fresh';
                ratesData.timestamp = new Date().toISOString();
                
                // Update Cache
                this.updateCache(base, ratesData);
                return ratesData;
            }
            throw new Error('Primary API returned invalid data');
        } catch (error) {
            console.error(`[Primary API Failed]: ${error.message}`);
            // Fallback to secondary API
            try {
                console.log(`[Fallback API] Fetching from Frankfurter for base ${base}...`);
                const fallbackResponse = await axios.get(`https://api.frankfurter.app/latest?from=${base}`, {
                    timeout: 4000 // 4 seconds timeout
                });

                if (fallbackResponse.data && fallbackResponse.data.rates) {
                    ratesData.rates = fallbackResponse.data.rates;
                    // Frankfurter doesn't return base currency in rates, so let's add it as 1 for consistency
                    ratesData.rates[base] = 1.0; 
                    ratesData.source = 'frankfurter';
                    ratesData.status = 'fallback'; // Indicator that we used secondary source
                    ratesData.timestamp = new Date().toISOString();

                    // Update Cache
                    this.updateCache(base, ratesData);
                    return ratesData;
                }
                throw new Error('Fallback API returned invalid data');
            } catch (fallbackError) {
                console.error(`[Fallback API Failed]: ${fallbackError.message}`);
                
                // Both APIs failed, try to return Stale Cache
                const cachedData = this.getFromCache(base);
                if (cachedData) {
                    console.log(`[Cache Hit] Returning stale cache for ${base}`);
                    // Return cached data, overriding the status to 'stale'
                    return {
                        ...cachedData,
                        status: 'stale'
                    };
                }
                
                // Absolute worst case scenario: no APIs, no cache
                console.error(`[Complete Failure] No data available for ${base}`);
                ratesData.status = 'error';
                ratesData.message = 'Unable to fetch exchange rates at this time. Please try again later.';
                return ratesData;
            }
        }
    }

    updateCache(base, data) {
        cache[base] = {
            data: JSON.parse(JSON.stringify(data)), // deep copy just in case
            last_cached: Date.now()
        };
    }

    getFromCache(base) {
        return cache[base] ? cache[base].data : null;
    }
}

module.exports = new CurrencyService();
