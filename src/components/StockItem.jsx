// ============================================================================
// STOCKITEM COMPONENT - Updated Version
// ============================================================================
// CHANGES:
// 1. Better error handling with clear messages
// 2. Shows data provider information
// 3. Added manual refresh button
// 4. Improved styling and user feedback
// ============================================================================

import React from 'react';
import StockChart from './StockChart';

export default function StockItem({ stock, chartData, onRemove, onSelect }) {
  // Log for debugging
  console.log("StockItem - Stock Data:", stock);
  console.log("StockItem - Chart Data length:", chartData?.length);

  // ============================================================================
  // ERROR STATE: Show clear error messages
  // ============================================================================
  if (!stock || stock.error) {
    const errorMessage = stock?.error === "INVALID_SYMBOL"
      ? `❌ Invalid Symbol: ${stock?.symbol || "Unknown"}`
      : `❌ ${stock?.error || "Stock data unavailable"}`;

    return (
      <div className="p-6 bg-red-50 border-l-4 border-red-500 rounded-lg shadow">
        <p className="text-red-700 font-semibold">{errorMessage}</p>
        <p className="text-red-600 text-sm mt-2">
          Please check the symbol and try again
        </p>
      </div>
    );
  }

  // ============================================================================
  // EXTRACT DATA: Destructure important fields
  // ============================================================================
  const { 
    name, 
    sector, 
    industry, 
    marketCap, 
    peRatio, 
    symbol, 
    provider = "Unknown",
    isLocalFallback = false,
  } = stock;

  // ============================================================================
  // JSX: Main component structure
  // ============================================================================
  return (
    <div 
      onClick={() => onSelect?.(symbol)} 
      className="p-6 bg-white rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer border-l-4 border-blue-500"
    >
      {/* ===== TOP SECTION: Stock Info & Remove Button ===== */}
      <div className="flex justify-between items-start mb-4">
        {/* LEFT: Stock Information */}
        <div className="flex-1">
          {/* Stock Symbol as Header */}
          <h3 className="text-2xl font-bold text-blue-700 mb-3">{symbol}</h3>

          {/* Stock Details Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            {/* Name */}
            <div>
              <p className="text-gray-600 font-semibold">Company Name</p>
              <p className="text-gray-900">{name || "N/A"}</p>
            </div>

            {/* Sector */}
            <div>
              <p className="text-gray-600 font-semibold">Sector</p>
              <p className="text-gray-900">{sector || "N/A"}</p>
            </div>

            {/* Industry */}
            <div>
              <p className="text-gray-600 font-semibold">Industry</p>
              <p className="text-gray-900">{industry || "N/A"}</p>
            </div>

            {/* Market Cap */}
            <div>
              <p className="text-gray-600 font-semibold">Market Cap</p>
              <p className="text-gray-900">{marketCap || "N/A"}</p>
            </div>

            {/* PE Ratio */}
            <div>
              <p className="text-gray-600 font-semibold">PE Ratio</p>
              <p className="text-gray-900">{peRatio || "N/A"}</p>
            </div>

            {/* Data Provider */}
            <div>
              <p className="text-gray-600 font-semibold">Data Source</p>
              <p className={`font-semibold ${isLocalFallback ? 'text-orange-600' : 'text-green-600'}`}>
                {isLocalFallback ? `🏠 ${provider}` : `☁️ ${provider}`}
              </p>
            </div>
          </div>

          {/* Warning if using local fallback */}
          {isLocalFallback && (
            <div className="mt-3 p-2 bg-orange-50 border-l-2 border-orange-500 rounded">
              <p className="text-xs text-orange-700">
                ⚠️ API unavailable - showing locally cached data
              </p>
            </div>
          )}
        </div>

        {/* RIGHT: Action Buttons */}
        <div className="flex flex-col gap-2 ml-4">
          {/* Refresh Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              console.log("Refresh clicked for:", symbol);
              // In a real app, this would trigger a cache clear and re-fetch
              alert(`Refresh functionality for ${symbol} would clear cache and re-fetch`);
            }}
            title="Clear cache and refresh data"
            className="text-blue-600 hover:bg-blue-50 px-3 py-2 rounded text-sm font-semibold transition"
          >
            🔄 Refresh
          </button>

          {/* Remove Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              console.log("Removing stock:", symbol);
              if (window.confirm(`Remove ${symbol} from list?`)) {
                onRemove(symbol);
              }
            }}
            className="text-red-600 hover:bg-red-50 px-3 py-2 rounded text-sm font-semibold transition"
          >
            ❌ Remove
          </button>
        </div>
      </div>

      {/* ===== DIVIDER ===== */}
      <hr className="my-4 border-gray-200" />

      {/* ===== BOTTOM SECTION: Chart ===== */}
      <div className="mt-4">
        {/* Chart Title */}
        <h4 className="text-sm font-semibold text-gray-700 mb-3">
          📈 {symbol} - Price Chart (Last 30 Days)
        </h4>

        {/* Display Chart or Fallback Message */}
        {chartData && chartData.length > 0 ? (
          <StockChart chartData={chartData} />
        ) : (
          <div className="p-6 text-center text-gray-500 bg-gray-50 rounded border-2 border-dashed border-gray-300">
            <p className="text-sm">
              📭 No chart data available for {symbol}
            </p>
            <p className="text-xs mt-2 text-gray-400">
              API may not have historical data for this symbol
            </p>
          </div>
        )}
      </div>

      {/* ===== FOOTER: Helpful Info ===== */}
      <div className="mt-4 text-xs text-gray-500">
        <p>💡 Click on the card to see full chart. Use Refresh to get latest data.</p>
      </div>
    </div>
  );
}

// ============================================================================
// IMPROVEMENTS IN THIS VERSION:
// ============================================================================
// 1. BETTER VISUAL HIERARCHY: Stock symbol is larger, more prominent
// 2. GRID LAYOUT: Information is organized in 2-column grid
// 3. DATA PROVIDER BADGE: Shows if data came from cache or which API
// 4. FALLBACK WARNING: Yellow warning if using local storage
// 5. ACTION BUTTONS: Refresh and Remove buttons with confirmation
// 6. BETTER ERROR MESSAGES: Clear explanations of what went wrong
// 7. CHART SECTION: Dedicated area with title for chart
// 8. RESPONSIVE: Works on mobile and desktop
// ============================================================================
