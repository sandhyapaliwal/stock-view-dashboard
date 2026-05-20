// ============================================================================
// CACHE UTILITY - Smart Caching System
// ============================================================================
// This file handles all caching logic with automatic expiry
// Cache automatically clears after CACHE_DURATION milliseconds
// ============================================================================

// Cache duration: 30 minutes (1800000 ms)
// Change this value to cache for longer/shorter periods
export const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

// ============================================================================
// FUNCTION: Get cached data if it still exists and hasn't expired
// ============================================================================
export const getCachedData = (key) => {
  try {
    const item = localStorage.getItem(key);
    
    if (!item) {
      console.log(`  ℹ️ No cache found for key: ${key}`);
      return null;
    }

    // Parse the cached item (it's stored as JSON with timestamp)
    const cached = JSON.parse(item);
    const now = Date.now();

    // Check if cache has expired
    if (cached.expiry && now > cached.expiry) {
      console.log(`  ⏰ Cache expired for key: ${key}`);
      localStorage.removeItem(key); // Remove expired data
      return null;
    }

    console.log(`  ✅ Cache hit for key: ${key} (expires in ${Math.round((cached.expiry - now) / 1000)}s)`);
    return cached.data;
  } catch (error) {
    console.error(`  ❌ Error reading cache for ${key}:`, error);
    return null;
  }
};

// ============================================================================
// FUNCTION: Store data in cache with expiry timestamp
// ============================================================================
export const setCachedData = (key, data, duration = CACHE_DURATION) => {
  try {
    const cacheObject = {
      data: data,
      timestamp: Date.now(),
      expiry: Date.now() + duration, // Expiry time = now + duration
    };

    localStorage.setItem(key, JSON.stringify(cacheObject));
    console.log(`  💾 Data cached for key: ${key} (expires in ${Math.round(duration / 1000)}s)`);
  } catch (error) {
    // LocalStorage might be full
    console.error(`  ⚠️ Error setting cache for ${key}:`, error);
    
    // Try to clear old data if storage is full
    if (error.name === 'QuotaExceededError') {
      clearOldestCache();
      // Try again
      try {
        const cacheObject = {
          data: data,
          timestamp: Date.now(),
          expiry: Date.now() + duration,
        };
        localStorage.setItem(key, JSON.stringify(cacheObject));
      } catch (retryError) {
        console.error(`  ❌ Failed to cache even after cleanup:`, retryError);
      }
    }
  }
};

// ============================================================================
// FUNCTION: Clear the oldest cached item (for storage management)
// ============================================================================
const clearOldestCache = () => {
  const keys = Object.keys(localStorage);
  const stockCacheKeys = keys.filter(k => k.startsWith('stock-'));
  
  if (stockCacheKeys.length === 0) return;

  // Find the oldest cache entry
  let oldestKey = null;
  let oldestTimestamp = Infinity;

  stockCacheKeys.forEach(key => {
    try {
      const cached = JSON.parse(localStorage.getItem(key));
      if (cached.timestamp < oldestTimestamp) {
        oldestTimestamp = cached.timestamp;
        oldestKey = key;
      }
    } catch (error) {
      // Skip this key if it can't be parsed
    }
  });

  if (oldestKey) {
    localStorage.removeItem(oldestKey);
    console.log(`  🗑️ Removed oldest cache entry: ${oldestKey}`);
  }
};

// ============================================================================
// FUNCTION: Delete specific cache entry
// ============================================================================
export const deleteCacheEntry = (key) => {
  try {
    localStorage.removeItem(key);
    console.log(`  🗑️ Deleted cache for key: ${key}`);
  } catch (error) {
    console.error(`  ❌ Error deleting cache for ${key}:`, error);
  }
};

// ============================================================================
// FUNCTION: Get remaining cache time in seconds
// ============================================================================
export const getCacheExpiryTime = (key) => {
  try {
    const item = localStorage.getItem(key);
    if (!item) return 0;

    const cached = JSON.parse(item);
    const remaining = cached.expiry - Date.now();
    
    return Math.max(0, Math.round(remaining / 1000)); // Return seconds
  } catch (error) {
    return 0;
  }
};

// ============================================================================
// FUNCTION: Clear all stock-related cache
// ============================================================================
export const clearAllStockCache = () => {
  const keys = Object.keys(localStorage);
  let cleared = 0;

  keys.forEach(key => {
    if (key.startsWith('stock-')) {
      localStorage.removeItem(key);
      cleared++;
    }
  });

  console.log(`  🗑️ Cleared ${cleared} cache entries`);
  return cleared;
};

// ============================================================================
// FUNCTION: Get cache statistics (useful for debugging)
// ============================================================================
export const getCacheStats = () => {
  const keys = Object.keys(localStorage);
  const stockCacheKeys = keys.filter(k => k.startsWith('stock-'));
  let totalSize = 0;
  let validCount = 0;
  let expiredCount = 0;

  stockCacheKeys.forEach(key => {
    try {
      const item = localStorage.getItem(key);
      const cached = JSON.parse(item);
      
      totalSize += item.length;
      
      if (cached.expiry > Date.now()) {
        validCount++;
      } else {
        expiredCount++;
      }
    } catch (error) {
      // Skip invalid entries
    }
  });

  return {
    totalCacheEntries: stockCacheKeys.length,
    validEntries: validCount,
    expiredEntries: expiredCount,
    approximateSize: `${(totalSize / 1024).toFixed(2)} KB`,
  };
};
