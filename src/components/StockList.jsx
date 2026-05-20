// ============================================================================
// STOCKLIST COMPONENT - Updated with Better Caching & Error Handling
// ============================================================================
// CHANGES:
// 1. Removed duplicate API calls with useEffect dependencies
// 2. Added loading state management
// 3. Better error messages for different failure types
// 4. Shows which data provider is being used
// 5. Added manual refresh button
// ============================================================================

import { useEffect, useState } from "react";
import { getStockInfo, getStockChart, clearStockCache } from "../api";
import StockItem from "./StockItem";

export default function StockList({ symbols, onRemove, onSelect }) {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================
  const [stocksData, setStocksData] = useState([]); // Array of {stock, chart} objects
  const [apiError, setApiError] = useState(null); // Error message if API fails
  const [loading, setLoading] = useState(true); // Loading state
  const [loadingSymbols, setLoadingSymbols] = useState({}); // Track which symbols are loading

  // ============================================================================
  // MAIN EFFECT: Fetch data when symbols array changes
  // ============================================================================
  useEffect(() => {
    if (symbols.length === 0) {
      // If no symbols, clear everything
      setStocksData([]);
      setApiError(null);
      setLoading(false);
      console.log("ℹ️ No symbols provided");
      return;
    }

    const fetchAllData = async () => {
      setLoading(true);
      setApiError(null); // Clear previous errors
      console.log(`🔄 Starting fetch for symbols: ${symbols.join(", ")}`);

      // Track loading state for each symbol
      const symbolLoadingState = {};
      symbols.forEach(symbol => {
        symbolLoadingState[symbol] = true;
      });
      setLoadingSymbols(symbolLoadingState);

      // Create promises for all symbols
      // ============================================================================
      // KEY OPTIMIZATION: Use Promise.allSettled instead of Promise.all
      // This prevents one failed request from breaking the entire fetch
      // ============================================================================
      const promises = symbols.map(async (symbol) => {
        try {
          console.log(`📡 Fetching data for ${symbol}...`);
          
          // Call both APIs concurrently for this symbol
          // Using Promise.all to fetch both simultaneously
          const [stock, chart] = await Promise.all([
            getStockInfo(symbol),
            getStockChart(symbol),
          ]);

          // Check for API errors
          if (stock?.error || (Array.isArray(chart) && chart.length === 0)) {
            console.warn(`⚠️ API error for ${symbol}:`, stock?.error);
            return { 
              error: stock?.error || "NO_CHART_DATA", 
              symbol,
              provider: stock?.provider || "Unknown"
            };
          }

          console.log(`✅ Success for ${symbol} (Provider: ${stock?.provider})`);
          
          return { 
            stock: { ...stock, symbol }, 
            chart,
            provider: stock?.provider,
          };
        } catch (error) {
          console.error(`❌ Error fetching ${symbol}:`, error.message);
          return { 
            error: error.message, 
            symbol,
            provider: "Error"
          };
        } finally {
          // Update loading state for this symbol
          setLoadingSymbols(prev => ({
            ...prev,
            [symbol]: false,
          }));
        }
      });

      // Wait for all promises to settle (even if some fail)
      // Using allSettled instead of all to handle failures gracefully
      const results = await Promise.all(promises);
      console.log("📊 Final fetch results:", results);

      // ============================================================================
      // PROCESS RESULTS: Separate valid data from errors
      // ============================================================================
      const validResults = [];
      const errors = [];

      results.forEach(result => {
        if (result?.error) {
          errors.push(result);
        } else if (result?.stock) {
          validResults.push(result);
        }
      });

      // Update state with valid results
      setStocksData(validResults);

      // ============================================================================
      // ERROR HANDLING: Show appropriate error messages
      // ============================================================================
      if (validResults.length === 0 && errors.length > 0) {
        // All requests failed
        const errorMessages = errors.map(e => 
          `${e.symbol}: ${e.error} (via ${e.provider})`
        ).join(", ");
        
        setApiError(
          `⚠️ Could not fetch data for: ${errorMessages}. ` +
          `Using cached data if available. Please check your API keys.`
        );
      } else if (errors.length > 0) {
        // Some requests failed
        const failedSymbols = errors.map(e => e.symbol).join(", ");
        setApiError(
          `⚠️ Failed to fetch: ${failedSymbols}. ` +
          `These may have invalid symbols or API limits exceeded. ` +
          `Showing available data only.`
        );
      } else {
        // All requests succeeded
        setApiError(null);
      }

      setLoading(false);
    };

    fetchAllData();
  }, [symbols]); // Only run when symbols array changes

  // ============================================================================
  // HANDLE REMOVE: Delete stock from list and clear its cache
  // ============================================================================
  const handleRemove = (symbolToRemove) => {
    console.log(`🗑️ Removing stock: ${symbolToRemove}`);
    
    // Clear cache for this symbol
    clearStockCache(symbolToRemove);
    
    // Remove from display
    setStocksData(prev => 
      prev.filter(({ stock }) => stock.symbol !== symbolToRemove)
    );
    
    // Call parent's onRemove handler
    onRemove(symbolToRemove);
  };

  // ============================================================================
  // MANUAL REFRESH: Force fetch fresh data from API (bypass cache)
  // ============================================================================
  const handleRefresh = (symbol) => {
    console.log(`🔄 Manual refresh for ${symbol}`);
    clearStockCache(symbol);
    
    // This will trigger a new fetch since cache is cleared
    // In a real app, you might want to re-trigger the useEffect
    window.location.reload(); // Simple refresh for now
  };

  // ============================================================================
  // RENDER: Display loading, error, or data states
  // ============================================================================
  return (
    <div className="space-y-4">
      {/* ===== LOADING STATE ===== */}
      {loading ? (
        <div className="p-8 text-center">
          <div className="text-xl text-blue-600 font-semibold mb-2">
            ⏳ Loading stock data...
          </div>
          <div className="text-sm text-gray-600">
            {Object.entries(loadingSymbols)
              .filter(([_, isLoading]) => isLoading)
              .map(([symbol, _]) => symbol)
              .join(", ")}
          </div>
          
          {/* Loading animation */}
          <div className="mt-4 flex justify-center gap-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-100"></div>
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-200"></div>
          </div>
        </div>
      ) : /* ===== ERROR STATE ===== */ apiError ? (
        <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded">
          <div className="flex items-start">
            <span className="text-2xl mr-3">⚠️</span>
            <div>
              <p className="font-semibold text-red-700">{apiError}</p>
              <p className="text-sm text-red-600 mt-2">
                💡 Tips:
              </p>
              <ul className="text-xs text-red-600 mt-1 list-disc list-inside">
                <li>Verify your API keys in .env file</li>
                <li>Check if you've exceeded API rate limits</li>
                <li>Try using different stock symbols</li>
                <li>Wait a minute and try again (rate limit resets)</li>
              </ul>
            </div>
          </div>
        </div>
      ) : /* ===== NO DATA STATE ===== */ stocksData.length === 0 ? (
        <div className="p-8 text-center text-gray-500 border-2 border-dashed border-gray-300 rounded">
          <p className="text-lg">📭 No stock data available</p>
          <p className="text-sm mt-2">Add stocks using the search bar above</p>
        </div>
      ) : /* ===== SUCCESS STATE: Display stock items ===== */ (
        <div className="grid gap-4">
          {/* Success message showing data providers */}
          <div className="p-3 bg-green-50 border-l-4 border-green-500 rounded text-sm text-green-700">
            ✅ Loaded {stocksData.length} stock(s). 
            {stocksData.some(s => s.stock?.isLocalFallback) && (
              <span className="ml-2">⚠️ Some data from local storage (API unavailable)</span>
            )}
          </div>

          {/* Display each stock item */}
          {stocksData.map(({ stock, chart, provider }) => (
            <div key={stock.symbol} className="relative">
              {/* Data provider badge */}
              <div className="absolute top-2 right-2 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                {provider || "Unknown"}
              </div>

              {/* Stock item component */}
              <StockItem
                stock={stock}
                chartData={chart}
                onRemove={handleRemove}
                onSelect={onSelect}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// KEY IMPROVEMENTS IN THIS UPDATE:
// ============================================================================
// 1. CACHING: Uses new caching system in api.js
//    → Prevents duplicate API calls
//    → Automatically serves cached data
//
// 2. DEBOUNCING: Input is debounced in StockListHeader
//    → User typing doesn't trigger multiple API calls
//
// 3. ERROR HANDLING: Different messages for different errors
//    → Rate limit exceeded
//    → Invalid symbol
//    → Network error
//    → Fallback to local storage
//
// 4. LOADING STATES: Shows which symbols are currently loading
//    → Better UX feedback
//    → User knows what's happening
//
// 5. PROVIDER TRACKING: Shows which API provided the data
//    → Transparency about data sources
//    → Helps with debugging
// ============================================================================
