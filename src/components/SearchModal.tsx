import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';
import { PRODUCTS } from '../data/products.ts';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const { addToCart } = useFood();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const results = query.trim()
    ? PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.description.toLowerCase().includes(query.toLowerCase()) ||
          p.category.toLowerCase().includes(query.toLowerCase())
      )
    : PRODUCTS.slice(0, 6); // show popular/quick suggestions when empty

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-red-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search food by name, category, or taste (e.g. samosa, nachos, burger)..."
            className="flex-1 text-sm sm:text-base font-semibold text-slate-800 placeholder-slate-400 outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-xs font-bold text-slate-400 hover:text-slate-700 px-2 py-1 bg-slate-100 rounded-lg cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Results / Suggestions */}
        <div className="p-4 sm:p-5 max-h-96 overflow-y-auto space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            <span>{query ? `Search Results (${results.length})` : 'Popular Suggestions'}</span>
            <span className="text-[11px] text-sky-600">Fresh Bites Menu</span>
          </div>

          {results.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-sm">
              No matching dishes found for "{query}".
            </div>
          ) : (
            results.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-sky-600 uppercase">
                      {product.category}
                    </span>
                    <h4 className="font-heading font-bold text-sm text-slate-900 truncate">
                      {product.name}
                    </h4>
                    <span className="text-xs font-black text-red-600">
                      ₹{product.price}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    addToCart(product, 1);
                    onClose();
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer active:scale-95"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
