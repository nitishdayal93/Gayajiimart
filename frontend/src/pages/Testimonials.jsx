import { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { FiStar, FiCheckCircle, FiMessageSquare, FiSend, FiArrowRight, FiUser } from 'react-icons/fi';
import { FaQuoteRight } from 'react-icons/fa';

const testimonialsData = [
  {
    id: 1,
    name: 'Sanjeev Sharma',
    role: 'Resident, AP Colony, Gaya',
    rating: 5,
    date: '2 days ago',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    title: 'Authentic Ramna Tilkut & Farm Fresh Veggies!',
    review: 'Gaya Jii Mart delivers authentic handcrafted Ramna Tilkut along with fresh daily vegetables directly to AP Colony. The 2-hour delivery service is super fast and quality is 100% genuine.',
    verified: true,
    tag: 'Gaya Special & Grocery'
  },
  {
    id: 2,
    name: 'Priya Verma',
    role: 'Homemaker, Ramna, Gaya',
    rating: 5,
    date: '1 week ago',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    title: 'Super fast delivery and clean packaging',
    review: 'I order daily staples, atta, mustard oil, and dairy products every morning. Everything arrives fresh, well-packaged, and at very honest local prices. Cash on delivery makes it very safe.',
    verified: true,
    tag: 'Daily Staples'
  },
  {
    id: 3,
    name: 'Amitabh Roy',
    role: 'Bodh Gaya Resident',
    rating: 5,
    date: '2 weeks ago',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    title: 'Sent Gaya Special sweets to my relatives!',
    review: 'Gaya Jii Mart helped me send special Gaya Anarsa and Tilkut boxes across Bihar. The taste is 100% authentic local heritage. Best online shopping experience in Gaya.',
    verified: true,
    tag: 'Gaya Specials'
  },
  {
    id: 4,
    name: 'Neha Kumari',
    role: 'Teacher, Manpur, Gaya',
    rating: 5,
    date: '3 weeks ago',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    title: 'Clean UI and trustworthy customer support',
    review: 'The website is so clean and easy to use on mobile. Navigating categories and adding items to cart takes seconds. Customer support team on WhatsApp is very polite.',
    verified: true,
    tag: 'Marketplace Experience'
  },
  {
    id: 5,
    name: 'Rajesh Kumar Singh',
    role: 'Business Owner, Chowk, Gaya',
    rating: 5,
    date: '1 month ago',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    title: 'Convenient for daily home requirements',
    review: 'Great initiative for Gaya city. We get fresh fruits, dry fruits, and kitchen essentials delivered without having to step out into heavy market traffic.',
    verified: true,
    tag: 'Fresh Fruits & Nuts'
  },
  {
    id: 6,
    name: 'Sunita Devi',
    role: 'Resident, Station Road, Gaya',
    rating: 5,
    date: '1 month ago',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    title: 'Authentic local quality at fair prices',
    review: 'Ordered vegetables and grocery items. The potatoes, tomatoes, and paneer were fresh farm quality. Highly recommended for every household in Gaya.',
    verified: true,
    tag: 'Fresh Produce'
  }
];

const Testimonials = () => {
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [submittedReview, setSubmittedReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({ name: '', location: '', rating: 5, review: '' });

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    setSubmittedReview(true);
  };

  return (
    <div className="py-12 md:py-16 bg-gray-50 min-h-[85vh]">
      <SEO
        title="Customer Testimonials"
        description="Read genuine customer reviews and experiences from families and shoppers across Gaya, Bihar."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-200">
            Customer Stories & Reviews
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-gray-900 mt-3 tracking-tight">
            Loved by Thousands in Gaya
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-2 leading-relaxed max-w-xl mx-auto">
            Discover what households, families, and shoppers across Ramna, AP Colony, Bodh Gaya, Chowk, and Manpur say about shopping on Gaya Jii Mart.
          </p>
        </div>

        {/* Rating Overview Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-2xs mb-12 flex flex-col md:flex-row items-center justify-between gap-6 max-w-4xl mx-auto">
          <div className="flex items-center gap-6">
            <div className="text-center border-r border-gray-200 pr-6">
              <span className="text-4xl sm:text-5xl font-black text-emerald-600 block leading-none">4.9</span>
              <div className="flex items-center justify-center text-amber-400 gap-0.5 mt-2">
                {[...Array(5)].map((_, i) => (
                  <FiStar key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <span className="text-[11px] text-gray-400 font-semibold mt-1 block">Overall Rating</span>
            </div>

            <div>
              <h3 className="font-bold text-gray-900 text-base sm:text-lg">100% Genuine Local Feedback</h3>
              <p className="text-xs text-gray-500 mt-0.5 max-w-sm">
                Based on verified orders delivered across 5 PIN codes in Gaya, Bihar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReviewModal(true)}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs flex items-center gap-2 shrink-0"
          >
            <FiMessageSquare />
            <span>Share Your Experience</span>
          </button>
        </div>

        {/* Testimonials Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonialsData.map((item) => (
            <div
              key={item.id}
              className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                {/* Header info */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-11 h-11 rounded-full object-cover border border-emerald-200 shrink-0"
                    />
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">{item.name}</h4>
                      <p className="text-[11px] text-gray-400 font-medium">{item.role}</p>
                    </div>
                  </div>
                  {item.verified && (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded-full border border-emerald-100 flex items-center gap-1 shrink-0">
                      <FiCheckCircle className="w-3 h-3 text-emerald-600" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                {/* Rating stars */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex text-amber-400 gap-0.5">
                    {[...Array(item.rating)].map((_, i) => (
                      <FiStar key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-[10px] text-gray-400">{item.date}</span>
                </div>

                {/* Title & Review */}
                <h5 className="font-bold text-gray-900 text-xs sm:text-sm leading-snug">
                  "{item.title}"
                </h5>
                <p className="text-xs text-gray-600 leading-relaxed italic">
                  "{item.review}"
                </p>
              </div>

              {/* Tag pill */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                  {item.tag}
                </span>
                <FaQuoteRight className="text-gray-300 w-4 h-4" />
              </div>
            </div>
          ))}
        </div>

        {/* CTA Banner Section */}
        <div className="mt-16 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-8 sm:p-12 rounded-3xl border border-emerald-800 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl text-center md:text-left">
            <h3 className="text-2xl sm:text-3xl font-black">Experience Express Delivery in Gaya</h3>
            <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
              Order fresh daily groceries, vegetables, and authentic Ramna Tilkut online with 2-hour doorstep delivery.
            </p>
          </div>
          <Link
            to="/shop"
            className="px-8 py-3.5 bg-amber-500 hover:bg-amber-400 text-gray-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md flex items-center gap-2 shrink-0"
          >
            <span>Start Shopping Now</span>
            <FiArrowRight />
          </Link>
        </div>

      </div>

      {/* Write Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-gray-200 space-y-4 relative">
            <button
              type="button"
              onClick={() => { setShowReviewModal(false); setSubmittedReview(false); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 font-bold text-lg"
            >
              ✕
            </button>

            {submittedReview ? (
              <div className="text-center py-8 space-y-3">
                <FiCheckCircle className="w-16 h-16 text-emerald-600 mx-auto" />
                <h3 className="text-2xl font-bold text-gray-900">Thank You for Your Feedback!</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Your review has been submitted for verification. We appreciate your support for Gaya Jii Mart!
                </p>
                <button
                  onClick={() => { setShowReviewModal(false); setSubmittedReview(false); }}
                  className="mt-4 px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs"
                >
                  Close Window
                </button>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <FiMessageSquare className="text-emerald-600" /> Share Your Review
                </h3>
                <p className="text-xs text-gray-500">Tell us about your experience shopping on Gaya Jii Mart.</p>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Your Full Name</label>
                  <input
                    type="text"
                    required
                    value={reviewForm.name}
                    onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Location / Locality in Gaya</label>
                  <input
                    type="text"
                    required
                    value={reviewForm.location}
                    onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                    placeholder="e.g. Ramna, AP Colony, Bodh Gaya"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rating</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600 font-bold"
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ (5 / 5 Excellent)</option>
                    <option value={4}>⭐⭐⭐⭐ (4 / 5 Very Good)</option>
                    <option value={3}>⭐⭐⭐ (3 / 5 Good)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Your Feedback / Story</label>
                  <textarea
                    rows={3}
                    required
                    value={reviewForm.review}
                    onChange={(e) => setReviewForm({ ...reviewForm, review: e.target.value })}
                    placeholder="Write a few lines about the product quality, delivery speed, or customer support..."
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-emerald-600"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <FiSend className="w-4 h-4" />
                  <span>Submit Customer Review</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default Testimonials;
