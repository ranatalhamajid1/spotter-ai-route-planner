import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Search, Clock, Star, Loader2, X, Navigation } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const RECENT_SEARCHES = ['Chicago, IL', 'Dallas, TX', 'Houston, TX'];
const FAVORITES = [
  { name: 'Warehouse A', address: 'Indianapolis, IN' },
  { name: 'Main Terminal', address: 'Atlanta, GA' },
  { name: 'Distribution Center', address: 'Columbus, OH' }
];

export default function LocationPicker({ value, onChange, placeholder, icon: Icon = MapPin, color = 'text-brand-500' }) {
  const [query, setQuery] = useState(value || '');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const wrapperRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Sync external value changes
  useEffect(() => {
    if (value !== query) {
      setQuery(value || '');
    }
  }, [value]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced Search
  useEffect(() => {
    if (!query || query.length < 3 || !isOpen) {
      setResults([]);
      return;
    }

    // Don't search if the query exactly matches the selected value
    if (query === value) return;

    const timer = setTimeout(() => {
      performSearch(query);
    }, 400);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const performSearch = async (searchQuery) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    
    setIsLoading(true);
    setError(null);
    
    try {
      const res = await axios.get(`https://nominatim.openstreetmap.org/search`, {
        params: {
          q: searchQuery,
          format: 'json',
          limit: 5,
          addressdetails: 1
        },
        signal: abortControllerRef.current.signal
      });
      
      const formattedResults = res.data.map(item => ({
        display_name: item.display_name,
        city: item.address.city || item.address.town || item.address.village || '',
        state: item.address.state || '',
        lat: item.lat,
        lon: item.lon
      }));
      
      setResults(formattedResults);
    } catch (err) {
      if (!axios.isCancel(err)) {
        console.error("Geocoding error:", err);
        setError("Failed to fetch locations.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (selectedText) => {
    setQuery(selectedText);
    onChange(selectedText);
    setIsOpen(false);
  };

  const showDropdown = isOpen && (query.length >= 3 || !query);

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <div className="relative">
        <Icon size={14} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${color}`} />
        <input
          type="text"
          className="input-field pl-10 pr-10 w-full"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          autoComplete="off"
        />
        {query && (
          <button 
            type="button"
            onClick={() => { setQuery(''); onChange(''); setIsOpen(true); }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600 dark:hover:text-surface-300"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 w-full mt-1.5 bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl shadow-lg overflow-hidden flex flex-col"
          >
            <div className="max-h-64 overflow-y-auto p-1 custom-scrollbar">
              
              {/* Loading State */}
              {isLoading && (
                <div className="flex items-center justify-center p-4 text-surface-500 text-sm">
                  <Loader2 size={16} className="animate-spin mr-2" />
                  Searching locations...
                </div>
              )}

              {/* Error State */}
              {error && !isLoading && (
                <div className="p-3 text-sm text-danger-500 text-center">
                  {error}
                </div>
              )}

              {/* Search Results */}
              {!isLoading && query.length >= 3 && results.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider">Search Results</div>
                  {results.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSelect(r.display_name)}
                      className="w-full text-left flex items-start gap-3 p-2.5 hover:bg-surface-100 dark:hover:bg-surface-700 rounded-lg transition-colors group"
                    >
                      <MapPin size={16} className="text-brand-500 mt-0.5 opacity-70 group-hover:opacity-100" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-surface-900 dark:text-surface-100 truncate">
                          {r.city ? `${r.city}, ${r.state}` : r.display_name.split(',')[0]}
                        </div>
                        <div className="text-xs text-surface-500 truncate">{r.display_name}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* No Results */}
              {!isLoading && query.length >= 3 && results.length === 0 && !error && (
                <div className="p-4 text-sm text-surface-500 text-center">
                  No locations found for "{query}"
                </div>
              )}

              {/* Default View (Recent & Favorites) */}
              {!query && (
                <>
                  <div className="mb-1">
                    <div className="px-3 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider">Favorites</div>
                    {FAVORITES.map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelect(f.address)}
                        className="w-full text-left flex items-center gap-3 p-2.5 hover:bg-surface-100 dark:hover:bg-surface-700 rounded-lg transition-colors group"
                      >
                        <Star size={14} className="text-warning-500 opacity-70 group-hover:opacity-100" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-surface-900 dark:text-surface-100">{f.name}</div>
                          <div className="text-xs text-surface-500">{f.address}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                  
                  <div className="border-t border-surface-200 dark:border-surface-700 mt-1 pt-1">
                    <div className="px-3 py-1.5 text-[10px] font-semibold text-surface-400 uppercase tracking-wider">Recent Searches</div>
                    {RECENT_SEARCHES.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSelect(r)}
                        className="w-full text-left flex items-center gap-3 p-2.5 hover:bg-surface-100 dark:hover:bg-surface-700 rounded-lg transition-colors group"
                      >
                        <Clock size={14} className="text-surface-400 group-hover:text-brand-500" />
                        <span className="text-sm text-surface-700 dark:text-surface-300">{r}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
