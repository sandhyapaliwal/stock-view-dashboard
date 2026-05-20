// ============================================================================
// DEBOUNCE UTILITY - Prevent excessive function calls
// ============================================================================
// This hook delays function execution until user stops interacting
// Example: User types "AAPL" → we wait 500ms before API call
// If user types "AAPLL" → we cancel previous call and wait 500ms again
// ============================================================================

import { useRef, useCallback } from 'react';

/**
 * useDebounce Hook
 * 
 * @param {Function} callback - Function to debounce
 * @param {number} delay - Delay in milliseconds (default: 500ms)
 * @returns {Function} Debounced function
 * 
 * EXAMPLE USAGE:
 * ============
 * const debouncedSearch = useDebounce((value) => {
 *   console.log('Searching for:', value);
 *   // API call here
 * }, 500);
 * 
 * // In input change handler:
 * const handleInputChange = (e) => {
 *   const value = e.target.value;
 *   debouncedSearch(value); // This will wait 500ms before executing
 * };
 */
export const useDebounce = (callback, delay = 500) => {
  // Store the timeout ID so we can cancel it
  const timeoutRef = useRef(null);

  // Return the debounced function
  return useCallback(
    (...args) => {
      // If a previous timeout exists, cancel it
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        console.log('⏱️ Cancelled previous debounced call');
      }

      // Set a new timeout
      timeoutRef.current = setTimeout(() => {
        console.log(`⏱️ Executing debounced function after ${delay}ms`);
        callback(...args);
      }, delay);
    },
    [callback, delay]
  );
};

/**
 * ALTERNATIVE: useDebounceValue Hook
 * 
 * If you want to debounce a state value instead of a function:
 * 
 * const [searchInput, setSearchInput] = useState('');
 * const debouncedSearchInput = useDebounceValue(searchInput, 500);
 * 
 * Then use debouncedSearchInput in your useEffect
 */
export const useDebounceValue = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = require('react').useState(value);

  require('react').useEffect(() => {
    // Set a timeout to update the debounced value
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup: cancel timeout if component unmounts or value changes
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};

/**
 * ALTERNATIVE: Standalone debounce function (not a hook)
 * 
 * Use this if you need debouncing outside of React components
 * 
 * EXAMPLE:
 * ========
 * const debouncedFetch = debounce((symbol) => {
 *   console.log('Fetching:', symbol);
 * }, 500);
 * 
 * button.addEventListener('click', () => debouncedFetch('AAPL'));
 */
export const debounce = (callback, delay = 500) => {
  let timeoutId;

  return (...args) => {
    // Cancel previous call
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    // Create new timeout
    timeoutId = setTimeout(() => {
      callback(...args);
    }, delay);
  };
};

/**
 * ALTERNATIVE: Throttle function (different from debounce)
 * 
 * Debounce: Wait until user stops (delays execution until quiet period)
 * Throttle: Execute at most once per time interval (limits frequency)
 * 
 * Use throttle for: scroll, resize, mousemove events
 * Use debounce for: search input, autocomplete, API calls
 * 
 * EXAMPLE:
 * ========
 * const throttledScroll = throttle(() => {
 *   console.log('Scroll event');
 * }, 1000); // Max once per second
 * 
 * window.addEventListener('scroll', throttledScroll);
 */
export const throttle = (callback, interval = 1000) => {
  let lastTime = 0;
  let timeoutId;

  return (...args) => {
    const now = Date.now();

    if (now - lastTime >= interval) {
      // Enough time has passed, execute immediately
      lastTime = now;
      callback(...args);
    } else {
      // Not enough time passed, schedule for later
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        lastTime = Date.now();
        callback(...args);
      }, interval - (now - lastTime));
    }
  };
};
