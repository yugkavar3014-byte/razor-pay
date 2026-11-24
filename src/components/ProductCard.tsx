import React, { useState } from 'react';
import { Heart, Plus, Minus, ShoppingBag, Sparkles, Check, Flame } from 'lucide-react';
import { ProductItem, PAIRINGS } from '../data/products.ts';
import { useFood } from '../context/FoodContext.tsx';

interface ProductCardProps {
  product: ProductItem;
  onOpenCustomizer?: (product: ProductItem) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleFavorite, isFavorite } = useFood();
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedVariant, setSelectedVariant] = useState<string>(
    product.category === 'Pizza' ? product.name : ''
  );
  const [isAddedFeedback, setIsAddedFeedback] = useState(false);

  const favorited = isFavorite(product.id);

  // If this is a Pizza card or has size variants
  const isPizza = product.category === 'Pizza';

  // Determine current active price
  const currentPrice = product.price;

  // Pairing for this item (e.g. Nachos -> Cheese Dip, Burgers -> Coke, Momos -> Mojito)
  const pairing = product.pairingIds && product.pairingIds.length > 0
    ? PAIRINGS.find((p) => product.pairingIds?.includes(p.id))
    : null;

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setIsAddedFeedback(true);
    setTimeout(() => setIsAddedFeedback(false), 1200);
  };

  const handleAddPairing = (e: React.MouseEvent, pairingItem: typeof PAIRINGS[0]) => {
    e.stopPropagation();
    addToCart({
      id: pairingItem.id,
      name: pairingItem.name,
      price: pairingItem.price,
      image: pairingItem.image,
    });
  };

  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
      <div>
        {/* Product Image Container */}
        <div className="relative aspect-4/3 w-full overflow-hidden bg-slate-100">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Top Overlays */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
            {/* Category / Veg Badge */}
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <span className="flex items-center gap-1 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-700 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                {product.category}
              </span>
              {product.isPopular && (
                <span className="bg-red-600 text-white text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-xs">
                  <Flame className="w-3 h-3 fill-white" /> Popular
                </span>
              )}
            </div>

            {/* Heart Wishlist Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(product.id);
              }}
              aria-label={favorited ? `Remove ${product.name} from favourites` : `Add ${product.name} to favourites`}
              className={`p-2.5 rounded-full backdrop-blur-md transition-all duration-200 pointer-events-auto cursor-pointer shadow-xs active:scale-125 ${
                favorited
                  ? 'bg-rose-50 text-red-600'
                  : 'bg-white/90 text-slate-500 hover:text-red-600 hover:bg-white'
              }`}
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  favorited ? 'fill-red-600 text-red-600' : ''
                }`}
              />
            </button>
          </div>

          {/* Portion Tag on bottom of image */}
          {product.portion && (
            <div className="absolute bottom-2.5 left-3 bg-slate-900/85 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-lg shadow-xs">
              {product.portion}
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <h3 className="font-heading font-extrabold text-base sm:text-lg text-slate-900 tracking-tight group-hover:text-red-600 transition-colors">
              {product.name}
            </h3>
            <span className="font-heading font-black text-lg text-red-600 whitespace-nowrap">
              ₹{currentPrice}
            </span>
          </div>

          <p className="text-slate-500 text-xs sm:text-sm line-clamp-2 leading-relaxed mb-3">
            {product.description}
          </p>

          {/* Recommended Pairing Quick Upsell (e.g. Nachos -> Cheese Dip) */}
          {pairing && (
            <div className="mb-3.5 p-2 bg-gradient-to-r from-sky-50 to-amber-50/60 rounded-xl border border-sky-100 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="font-semibold text-slate-700 truncate">
                  Pair with <span className="font-bold text-slate-900">{pairing.name}</span>
                </span>
                <span className="text-red-600 font-bold shrink-0">(+₹{pairing.price})</span>
              </div>
              <button
                onClick={(e) => handleAddPairing(e, pairing)}
                aria-label={`Add pairing ${pairing.name}`}
                className="bg-white hover:bg-sky-600 hover:text-white text-sky-700 border border-sky-200 px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 shadow-2xs"
              >
                + Add
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card Bottom: Stepper and Add to Cart Button */}
      <div className="p-4 sm:p-5 pt-0">
        <div className="flex items-center gap-2">
          {/* Quantity Stepper */}
          <div className="flex items-center bg-slate-100 rounded-2xl p-1 border border-slate-200/80">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-7 h-7 rounded-xl bg-white text-slate-700 hover:text-red-600 flex items-center justify-center font-bold text-sm shadow-xs cursor-pointer active:scale-95"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-7 text-center font-extrabold text-xs text-slate-800">
              {quantity}
            </span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="w-7 h-7 rounded-xl bg-white text-slate-700 hover:text-red-600 flex items-center justify-center font-bold text-sm shadow-xs cursor-pointer active:scale-95"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Prominent Red Add to Cart Action */}
          <button
            onClick={handleAddToCart}
            aria-label={`Add ${product.name} to cart`}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl font-extrabold text-xs sm:text-sm transition-all duration-200 cursor-pointer shadow-sm active:scale-95 ${
              isAddedFeedback
                ? 'bg-emerald-600 text-white shadow-emerald-500/30'
                : 'bg-red-600 hover:bg-red-700 text-white shadow-red-500/25 hover:shadow-red-500/40'
            }`}
          >
            {isAddedFeedback ? (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
