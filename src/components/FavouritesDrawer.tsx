import React from 'react';
import { X, Heart, ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';
import { PRODUCTS } from '../data/products.ts';

export const FavouritesDrawer: React.FC = () => {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    favorites,
    toggleFavorite,
    addToCart,
  } = useFood();

  if (!isWishlistOpen) return null;

  const favoriteProducts = PRODUCTS.filter((p) => favorites.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsWishlistOpen(false)}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/60 via-white to-red-50/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-xs">
                <Heart className="w-5 h-5 fill-white" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-lg text-slate-900">
                  My Favourites
                </h3>
                <p className="text-xs text-slate-500">
                  {favoriteProducts.length} saved snack{favoriteProducts.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsWishlistOpen(false)}
              aria-label="Close favourites"
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* List or Empty State */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {favoriteProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <div className="w-20 h-20 rounded-full bg-rose-50 text-rose-300 flex items-center justify-center mb-4">
                  <Heart className="w-10 h-10" />
                </div>
                <h4 className="font-heading font-bold text-slate-800 text-base mb-1">
                  No Favourites Yet
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mb-6">
                  Tap the heart icon on any product card to bookmark your most-loved dishes!
                </p>
                <button
                  onClick={() => setIsWishlistOpen(false)}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Explore Food Items
                </button>
              </div>
            ) : (
              favoriteProducts.map((product) => (
                <div
                  key={product.id}
                  className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-100 group-hover:scale-105 transition-transform"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider block">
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

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => addToCart(product, 1)}
                      aria-label={`Add ${product.name} to cart`}
                      className="bg-red-600 hover:bg-red-700 text-white p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition-all cursor-pointer active:scale-95"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Add</span>
                    </button>
                    <button
                      onClick={() => toggleFavorite(product.id)}
                      aria-label={`Remove ${product.name} from favourites`}
                      className="p-2 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {favoriteProducts.length > 0 && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/60">
              <button
                onClick={() => {
                  favoriteProducts.forEach((p) => addToCart(p, 1));
                  setIsWishlistOpen(false);
                }}
                className="w-full bg-slate-900 hover:bg-red-600 text-white py-3 rounded-2xl font-extrabold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>Add All Favourites to Cart</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
