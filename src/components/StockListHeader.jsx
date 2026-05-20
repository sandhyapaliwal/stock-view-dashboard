import React, { useState } from "react";
import { useDebounce } from "../utils/debounce";

export default function StockListHeader({ onAddStock }) {
  const [symbol, setSymbol] = useState("");
  const [isDebouncing, setIsDebouncing] = useState(false);

  // ✅ Debounced function (runs after user stops typing)
  const debouncedAddStock = useDebounce((symbolValue) => {
  const trimmed = symbolValue.trim().toUpperCase();

  if (!trimmed) {
    setIsDebouncing(false);
    return;
  }

  // ✅ ADD THIS CONDITION
  if (trimmed.length < 3) {
    console.log("⏳ Waiting for full symbol...");
    setIsDebouncing(false);
    return;
  }

  // Validate format
  if (!/^[A-Z0-9]{1,5}$/.test(trimmed)) {
    console.warn(`⚠️ Invalid symbol: ${trimmed}`);
    setIsDebouncing(false);
    return;
  }

  console.log(`✅ Debounced add stock: ${trimmed}`);
  onAddStock(trimmed);

  setSymbol("");
  setIsDebouncing(false);
}, 500);

  // ✅ Handle typing (NO FREEZE)
  const handleInputChange = (e) => {
    const value = e.target.value;
    setSymbol(value);

    if (value.trim()) {
      setIsDebouncing(true);
      console.log(`⏳ Typing: "${value}"`);
      
    } else {
      setIsDebouncing(false);
    }
  };

  // ✅ Manual submit (button / Enter)
  const handleSubmit = () => {
    const trimmed = symbol.trim().toUpperCase();

    if (!trimmed) {
      alert("Please enter a stock symbol");
      return;
    }

    if (!/^[A-Z0-9]{1,5}$/.test(trimmed)) {
      alert("Invalid symbol format (1-5 letters/numbers)");
      return;
    }

    console.log(`✅ Manual add: ${trimmed}`);
    onAddStock(trimmed);

    setSymbol("");
    setIsDebouncing(false);
  };

  // ✅ Enter key support
  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col gap-2 p-4 bg-blue-50 rounded-lg relative">
      
      {/* INPUT + BUTTON */}
      <div className="flex gap-4 items-center">
        <div className="flex-1 relative">
          <input
            type="text"
            value={symbol}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder="Enter Stock Symbol (e.g., AAPL)"
            className="w-full p-3 rounded-md border-2 border-blue-300 focus:border-blue-600 focus:outline-none transition"
          />

          {/* ✅ Debounce indicator (NO DISABLE) */}
          {isDebouncing && (
            <div className="absolute right-3 top-3 text-sm text-blue-600 font-semibold">
              <span className="animate-pulse">⏳ Typing...</span>
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={!symbol.trim()}
          className={`px-6 py-3 rounded-md font-semibold transition ${
            symbol.trim()
              ? "bg-green-600 text-white hover:bg-green-700"
              : "bg-gray-300 text-gray-600 cursor-not-allowed"
          }`}
        >
          ➕ Add
        </button>
      </div>

      {/* HELP TEXT */}
      <p className="text-xs text-gray-600">
        💡 Type symbol → auto add after 0.5s OR press Enter
      </p>
    </div>
  );
}