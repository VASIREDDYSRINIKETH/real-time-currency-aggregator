import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { RefreshCw, MapPin, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [baseCurrency, setBaseCurrency] = useState('USD');

  const fetchRates = async (currency = 'USD') => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`http://localhost:3000/api/rates?base=${currency}`);
      setData(response.data);
    } catch (err) {
      if (err.response && err.response.data) {
        setData(err.response.data); // It returns partial error data with status
      } else {
        setError('Network error. Is the backend running?');
        setData({ status: 'error', message: 'Network error. Service unreachable.' });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates(baseCurrency);
    
    // Auto-refresh every 5 minutes
    const interval = setInterval(() => {
      fetchRates(baseCurrency);
    }, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [baseCurrency]);

  const handleRefresh = () => {
    fetchRates(baseCurrency);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'fresh': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'fallback': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'stale': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'error': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'fresh': return <CheckCircle2 className="w-4 h-4 mr-1.5" />;
      case 'fallback': return <AlertCircle className="w-4 h-4 mr-1.5" />;
      case 'stale': return <Clock className="w-4 h-4 mr-1.5" />;
      case 'error': return <AlertCircle className="w-4 h-4 mr-1.5" />;
      default: return null;
    }
  };

  const getStatusMessage = (status) => {
    switch (status) {
      case 'fresh': return 'Live Data';
      case 'fallback': return 'Slightly Delayed (Secondary Source)';
      case 'stale': return 'Offline Mode (Cached Data)';
      case 'error': return 'Connection Error';
      default: return 'Unknown';
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return 'Unknown';
    return new Date(isoString).toLocaleTimeString(undefined, {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  // Important currencies to show at the top
  const priorityCurrencies = ['EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'INR'];

  const renderRates = () => {
    if (!data || !data.rates) return null;

    const rates = data.rates;
    const sortedKeys = Object.keys(rates).sort((a, b) => {
      const aPriority = priorityCurrencies.indexOf(a);
      const bPriority = priorityCurrencies.indexOf(b);
      if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
      if (aPriority !== -1) return -1;
      if (bPriority !== -1) return 1;
      return a.localeCompare(b);
    });

    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-6">
        {sortedKeys.map(currency => {
          if (currency === data.base) return null;
          return (
            <div key={currency} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="text-gray-500 text-sm font-medium mb-1">{currency}</div>
              <div className="text-2xl font-bold text-gray-900">
                {(rates[currency]).toFixed(4)}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Global Exchange Rates</h1>
            <p className="text-gray-500 mt-2">Reliable currency tracking for travelers and businesses.</p>
          </div>
          
          {data && data.status && (
            <div className={`flex items-center px-4 py-2 rounded-full border text-sm font-medium ${getStatusColor(data.status)}`}>
              {getStatusIcon(data.status)}
              {getStatusMessage(data.status)}
            </div>
          )}
        </header>

        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 pb-6 mb-2">
            
            <div className="flex items-center gap-3">
              <span className="text-gray-600 font-medium whitespace-nowrap">Base Currency:</span>
              <select 
                value={baseCurrency}
                onChange={(e) => setBaseCurrency(e.target.value)}
                className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 font-semibold"
                disabled={loading}
              >
                <option value="USD">🇺🇸 USD - US Dollar</option>
                <option value="EUR">🇪🇺 EUR - Euro</option>
                <option value="GBP">🇬🇧 GBP - British Pound</option>
                <option value="INR">🇮🇳 INR - Indian Rupee</option>
                <option value="JPY">🇯🇵 JPY - Japanese Yen</option>
                <option value="AUD">🇦🇺 AUD - Australian Dollar</option>
                <option value="CAD">🇨🇦 CAD - Canadian Dollar</option>
              </select>
            </div>

            <div className="flex items-center gap-4 text-sm text-gray-500 w-full sm:w-auto justify-between sm:justify-end">
              {data && data.timestamp && (
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1.5" />
                  Last updated: {formatTime(data.timestamp)}
                </div>
              )}
              <button 
                onClick={handleRefresh}
                disabled={loading}
                className="flex items-center justify-center p-2 rounded-full cursor-pointer hover:bg-gray-100 transition-colors bg-white border border-gray-200"
                title="Refresh rates"
              >
                <RefreshCw className={`w-4 h-4 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

          </div>

          {error && !data?.rates && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mt-6 flex items-start">
              <AlertCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold">Unable to fetch rates</h3>
                <p className="text-sm mt-1">{error}</p>
              </div>
            </div>
          )}

          {data && data.status === 'error' && !error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mt-6 flex items-start">
              <AlertCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold">Service Temporarily Unavailable</h3>
                <p className="text-sm mt-1">{data.message}</p>
              </div>
            </div>
          )}

          {loading && !data?.rates ? (
            <div className="flex justify-center items-center py-24">
              <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          ) : (
            renderRates()
          )}
          
        </section>

        <section className="max-w-2xl text-sm text-gray-500 mt-8 leading-relaxed">
          <p>
            <strong>Why our rates are reliable:</strong> We aggregate data from multiple public sources. 
            If our primary connection is slow or fails, we instantly switch to a secondary source. 
            In the rare event of a complete outage, we provide the most recent cached rates so you're never left in the dark.
          </p>
          {data && data.source && (
            <div className="mt-2 text-xs flex items-center">
              <MapPin className="w-3 h-3 mr-1" />
              Current Data Provider: <span className="font-medium ml-1 capitalize">{data.source}</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default App;
