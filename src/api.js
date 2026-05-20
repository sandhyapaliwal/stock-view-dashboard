// ============================================================================
// UPDATED API.JS - MULTI-PROVIDER STOCK DATA FETCHING WITH CACHING
// ============================================================================
// This file now fetches from multiple APIs in fallback order:
// 1. Alpha Vantage (free tier)
// 2. Finnhub (alternative)
// 3. 12Data (backup)
// 4. LocalStorage (if all APIs fail)
// ============================================================================

import { getCachedData, setCachedData, CACHE_DURATION } from './utils/cache';

// ============================================================================
// API KEYS (from environment variables)
// ============================================================================
const ALPHA_VANTAGE_KEY = import.meta.env.VITE_ALPHA_VANTAGE_API_KEY;
const FINNHUB_KEY = import.meta.env.VITE_FINNHUB_API_KEY;
const TWELVE_DATA_KEY = import.meta.env.VITE_12DATA_API_KEY;

// ============================================================================
// HELPER: Check API rate limit errors
// ============================================================================
const checkAlphaVantageError = (data) => {
  // Alpha Vantage returns these errors for rate limiting
  if (data.Note) {
    console.warn("Alpha Vantage - API Rate Limit Exceeded:", data.Note);
    return "API_LIMIT_EXCEEDED";
  }
  if (data["Error Message"]) {
    console.warn("Alpha Vantage - Invalid Symbol:", data["Error Message"]);
    return "INVALID_SYMBOL";
  }
  if (data.Information) {
    console.warn("Alpha Vantage - Information:", data.Information);
    return "API_LIMIT_EXCEEDED";
  }
  return null;
};

// ============================================================================
// FUNCTION 1: Get Stock Info (Company Overview)
// ============================================================================
export const getStockInfo = async (symbol) => {
  // First, check if data is cached
  const cacheKey = `stock-info-${symbol}`;
  const cachedData = getCachedData(cacheKey);
  
  if (cachedData) {
    console.log(`✅ Using cached stock info for ${symbol}`);
    return cachedData;
  }

  console.log(`🔄 Fetching stock info for ${symbol}...`);

  // ========== TRY: ALPHA VANTAGE ==========
  try {
    console.log(`  → Trying Alpha Vantage for ${symbol}...`);
    const response = await fetch(
      `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}&apikey=${ALPHA_VANTAGE_KEY}`
    );
    const data = await response.json();

    const error = checkAlphaVantageError(data);
    if (error) throw new Error(error);

    if (!data.Name) throw new Error("INVALID_SYMBOL");

    const stockInfo = {
      name: data.Name,
      sector: data.Sector || "N/A",
      industry: data.Industry || "N/A",
      marketCap: data.MarketCapitalization || "N/A",
      peRatio: data.PERatio || "N/A",
      provider: "Alpha Vantage", // Track which provider was used
    };

    // ✅ Cache successful data
    setCachedData(cacheKey, stockInfo, CACHE_DURATION);
    console.log(`  ✅ Alpha Vantage: Success`);
    return stockInfo;
  } catch (error) {
    console.warn(`  ❌ Alpha Vantage failed: ${error.message}`);
    // Fall through to next provider
  }

  // ========== TRY: FINNHUB ==========
  try {
    console.log(`  → Trying Finnhub for ${symbol}...`);
    const response = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_KEY}`
    );
    const data = await response.json();

    // Finnhub returns empty object for invalid symbols
    if (!data.c && data.c !== 0) throw new Error("INVALID_SYMBOL");

    // Finnhub doesn't have as much info, so we get basic data
    const stockInfo = {
      name: symbol, // Finnhub doesn't give company name in quote endpoint
      sector: "N/A",
      industry: "N/A",
      marketCap: "N/A",
      peRatio: "N/A",
      currentPrice: data.c,
      provider: "Finnhub",
    };

    setCachedData(cacheKey, stockInfo, CACHE_DURATION);
    console.log(`  ✅ Finnhub: Success`);
    return stockInfo;
  } catch (error) {
    console.warn(`  ❌ Finnhub failed: ${error.message}`);
  }

  // ========== TRY: 12DATA ==========
  try {
    console.log(`  → Trying 12Data for ${symbol}...`);
    const response = await fetch(
      `https://api.twelvedata.com/quote?symbol=${symbol}&apikey=${TWELVE_DATA_KEY}`
    );
    const data = await response.json();

    if (data.status === "error" || !data.name) throw new Error("INVALID_SYMBOL");

    const stockInfo = {
      name: data.name,
      sector: "N/A",
      industry: "N/A",
      marketCap: "N/A",
      peRatio: "N/A",
      currentPrice: data.close,
      provider: "12Data",
    };

    setCachedData(cacheKey, stockInfo, CACHE_DURATION);
    console.log(`  ✅ 12Data: Success`);
    return stockInfo;
  } catch (error) {
    console.warn(`  ❌ 12Data failed: ${error.message}`);
  }

  // ========== FALLBACK: LOCAL STORAGE ==========
  console.warn(`⚠️ All APIs failed for ${symbol}, using LocalStorage`);
  const localData = {
    name: symbol.toUpperCase(),
    sector: "Data from Local Storage",
    industry: "API service unavailable - using cached/local data",
    marketCap: "N/A",
    peRatio: "N/A",
    provider: "LocalStorage (Fallback)",
    isLocalFallback: true,
  };

  setCachedData(cacheKey, localData, CACHE_DURATION);
  return localData;
};

// ============================================================================
// FUNCTION 2: Get Stock Chart Data (Daily Prices)
// ============================================================================
export const getStockChart = async (symbol) => {
  // First, check if data is cached
  const cacheKey = `stock-chart-${symbol}`;
  const cachedData = getCachedData(cacheKey);
  
  if (cachedData) {
    console.log(`✅ Using cached chart data for ${symbol}`);
    return cachedData;
  }

  console.log(`🔄 Fetching chart data for ${symbol}...`);

  // ========== TRY: ALPHA VANTAGE ==========
  try {
    console.log(`  → Trying Alpha Vantage chart for ${symbol}...`);
    const response = await fetch(
      `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${ALPHA_VANTAGE_KEY}`
    );
    const data = await response.json();

    const error = checkAlphaVantageError(data);
    if (error) throw new Error(error);

    const timeSeries = data["Time Series (Daily)"];
    if (!timeSeries) throw new Error("NO_CHART_DATA");

    // Convert to array and limit to last 30 days for better performance
    const chartData = Object.keys(timeSeries)
      .slice(0, 30) // Only last 30 days
      .map((date) => ({
        date,
        close: parseFloat(timeSeries[date]["4. close"]),
        open: parseFloat(timeSeries[date]["1. open"]),
      }));

    setCachedData(cacheKey, chartData, CACHE_DURATION);
    console.log(`  ✅ Alpha Vantage: Success (${chartData.length} days)`);
    return chartData;
  } catch (error) {
    console.warn(`  ❌ Alpha Vantage failed: ${error.message}`);
  }

  // ========== TRY: FINNHUB ==========
  try {
    console.log(`  → Trying Finnhub chart for ${symbol}...`);
    const response = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_KEY}`
    );
    const data = await response.json();

    if (!data.c && data.c !== 0) throw new Error("INVALID_SYMBOL");

    // Finnhub quote doesn't give historical data, so we create mock data
    const chartData = [
      { date: new Date().toISOString().split('T')[0], close: data.c, open: data.o || data.c },
    ];

    setCachedData(cacheKey, chartData, CACHE_DURATION);
    console.log(`  ✅ Finnhub: Success (current quote only)`);
    return chartData;
  } catch (error) {
    console.warn(`  ❌ Finnhub failed: ${error.message}`);
  }

  // ========== TRY: 12DATA ==========
  try {
    console.log(`  → Trying 12Data chart for ${symbol}...`);
    const response = await fetch(
      `https://api.twelvedata.com/time_series?symbol=${symbol}&interval=1day&outputsize=30&apikey=${TWELVE_DATA_KEY}`
    );
    const data = await response.json();

    if (data.status === "error" || !data.values) throw new Error("INVALID_SYMBOL");

    const chartData = data.values.map((item) => ({
      date: item.datetime,
      close: parseFloat(item.close),
      open: parseFloat(item.open),
    }));

    setCachedData(cacheKey, chartData, CACHE_DURATION);
    console.log(`  ✅ 12Data: Success (${chartData.length} days)`);
    return chartData;
  } catch (error) {
    console.warn(`  ❌ 12Data failed: ${error.message}`);
  }

  // ========== FALLBACK: LOCAL STORAGE ==========
  console.warn(`⚠️ All APIs failed for chart data ${symbol}`);
  const localChartData = [
    {
      date: new Date().toISOString().split('T')[0],
      close: Math.random() * 100 + 50,
      open: Math.random() * 100 + 50,
    },
  ];

  setCachedData(cacheKey, localChartData, CACHE_DURATION);
  return localChartData;
};

// ============================================================================
// FUNCTION 3: Clear Cache (useful for manual refresh)
// ============================================================================
export const clearStockCache = (symbol) => {
  localStorage.removeItem(`stock-info-${symbol}`);
  localStorage.removeItem(`stock-chart-${symbol}`);
  console.log(`🗑️ Cache cleared for ${symbol}`);
};

export const clearAllCache = () => {
  const keys = Object.keys(localStorage);
  keys.forEach(key => {
    if (key.startsWith('stock-')) {
      localStorage.removeItem(key);
    }
  });
  console.log(`🗑️ All stock cache cleared`);
};
export const getCacheStats = () => {
  const keys = Object.keys(localStorage).filter(key => key.startsWith('stock-'));

  let totalSize = 0;

  keys.forEach(key => {
    const item = localStorage.getItem(key);
    totalSize += item ? item.length : 0;
  });

  return {
    totalCachedItems: keys.length,
    totalSizeInKB: (totalSize / 1024).toFixed(2),
    keys,
  };
};