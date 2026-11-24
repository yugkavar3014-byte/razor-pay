import React, { useState, useEffect } from 'react';
import { Star, MessageSquareQuote, Plus, Check, MapPin, User, Sparkles } from 'lucide-react';
import { useFood } from '../context/FoodContext.tsx';

interface ReviewItem {
  id: string;
  name: string;
  locality: string;
  rating: number;
  date: string;
  comment: string;
  item: string;
}

export const ReviewsSection: React.FC = () => {
  const { showNotification } = useFood();
  const [reviewsList, setReviewsList] = useState<ReviewItem[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form state
  const [reviewerName, setReviewerName] = useState('');
  const [locality, setLocality] = useState('');
  const [rating, setRating] = useState(5);
  const [favItem, setFavItem] = useState('Loaded Nachos');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/reviews')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setReviewsList(data);
        }
      })
      .catch(() => {
        // quiet fallback
      });
  }, []);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !comment.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: reviewerName.trim(),
          locality: locality.trim() || 'Ahmedabad',
          rating,
          item: favItem,
          comment: comment.trim(),
        }),
      });

      if (res.ok) {
        const newReview = await res.json();
        setReviewsList((prev) => [newReview, ...prev]);
        setReviewerName('');
        setLocality('');
        setComment('');
        setIsFormOpen(false);
        showNotification('Thank you for your review! ⭐');
      }
    } catch {
      // quiet catch
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-16 bg-slate-50/70 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 uppercase tracking-wider mb-2 border border-amber-100">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>Customer Testimonials</span>
            </div>
            <h2 className="font-heading font-black text-3xl sm:text-4xl text-slate-900 tracking-tight">
              What Foodies Say About Us
            </h2>
            <p className="mt-1 text-slate-500 text-xs sm:text-sm">
              Real feedback from food lovers across Ahmedabad.
            </p>
          </div>

          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="self-start md:self-auto bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold px-4 py-2.5 rounded-full text-xs sm:text-sm flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-red-600" />
            <span>Write a Review</span>
          </button>
        </div>

        {/* Review Form Drawer/Collapse */}
        {isFormOpen && (
          <form
            onSubmit={handleAddReview}
            className="mb-10 bg-white rounded-3xl p-6 border border-slate-200 shadow-md max-w-xl mx-auto space-y-4"
          >
            <h3 className="font-heading font-extrabold text-base text-slate-900">
              Share Your Experience with Fresh Bites
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Diya Sharma"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Area / Locality</label>
                <input
                  type="text"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. CG Road / Navrangpura"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-red-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Dish Ordered</label>
                <input
                  type="text"
                  value={favItem}
                  onChange={(e) => setFavItem(e.target.value)}
                  placeholder="e.g. Samosa & Chai"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Rating</label>
                <div className="flex gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Your Comments *</label>
              <textarea
                required
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the taste, packaging, and delivery time?"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-red-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2 rounded-xl text-xs shadow-xs cursor-pointer"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviewsList.map((review) => (
            <div
              key={review.id}
              className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex text-amber-500">
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">{review.date}</span>
                </div>

                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed mb-4 italic">
                  "{review.comment}"
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="font-heading font-extrabold text-xs text-slate-900">
                    {review.name}
                  </h4>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {review.locality}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-1 rounded-md">
                  {review.item}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
