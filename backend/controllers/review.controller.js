import Review from '../models/review.model.js';
import Product from '../models/product.model.js';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';
import { createAdminNotification } from '../services/notification.service.js';

/**
 * Reusable helper: Recalculates Product.ratings and Product.numReviews based strictly on APPROVED reviews.
 * @param {string|mongoose.Types.ObjectId} productId
 */
export const recalculateProductRating = async (productId) => {
  try {
    const product = await Product.findById(productId);
    if (!product) return;

    const approvedReviews = await Review.find({
      product: productId,
      status: { $in: ['APPROVED', 'approved'] }
    });

    const numReviews = approvedReviews.length;
    let avgRating = 0; // Baseline rating when no approved reviews yet

    if (numReviews > 0) {
      const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
      avgRating = Math.round((sum / numReviews) * 10) / 10;
    }

    product.ratings = avgRating;
    product.numReviews = numReviews;
    await product.save();
  } catch (err) {
    console.error(`recalculateProductRating error for product ${productId}:`, err);
  }
};

/**
 * Public Endpoint: Get Approved Reviews for a Product
 * GET /api/reviews/product/:productId
 */
export const getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      product: req.params.productId,
      status: { $in: ['APPROVED', 'approved'] }
    })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    console.error('getProductReviews error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch reviews' });
  }
};

/**
 * Customer: Submit a Product Review
 * POST /api/reviews
 */
export const createReview = async (req, res) => {
  try {
    const { productId, rating, title = '', comment, images = [] } = req.body;

    const numRating = Number(rating);
    if (!numRating || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5 stars' });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({ success: false, message: 'Review comment text is required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check duplicate review by same user for same product
    const existingReview = await Review.findOne({
      user: req.user._id,
      product: productId
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a review for this product. Thank you!'
      });
    }

    // Check if user has a delivered order containing this product (Verified Purchase)
    const deliveredOrder = await Order.findOne({
      user: req.user._id,
      orderStatus: 'Delivered',
      'orderItems.product': productId
    });

    const isVerifiedPurchase = Boolean(deliveredOrder);

    // Create review with APPROVED status so it displays on the storefront automatically
    const review = await Review.create({
      user: req.user._id,
      userName: req.user.name || 'Gaya Customer',
      product: productId,
      order: deliveredOrder?._id || undefined,
      rating: numRating,
      title: title.trim(),
      comment: comment.trim(),
      images: Array.isArray(images) ? images : [],
      isVerifiedPurchase,
      status: 'APPROVED'
    });

    // Automatically recalculate product rating & review count
    await recalculateProductRating(productId);

    // Trigger Admin Notification
    await createAdminNotification({
      recipientRole: 'PRODUCT_MANAGER',
      type: 'REVIEW_SUBMITTED',
      title: 'New Product Review Received',
      message: `New ${numRating}-star review submitted by ${review.userName} for product "${product.name}".`,
      link: '/admin/products',
      entityType: 'REVIEW',
      entityId: review._id,
      priority: 'NORMAL'
    }).catch(err => console.error("Notification Error:", err));

    return res.status(201).json({
      success: true,
      message: 'Thank you! Your review has been submitted successfully.',
      review
    });
  } catch (error) {
    console.error('createReview error:', error);
    return res.status(400).json({ success: false, message: error.message || 'Failed to submit review' });
  }
};

/**
 * Admin: Get All Reviews with Search, Filters, Sorting & Pagination
 * GET /api/admin/reviews or GET /api/reviews/admin
 */
export const getReviewsAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, status, rating, verified, sort = 'newest' } = req.query;

    const query = {};

    // Search logic across review comment, title, userName, or populated fields
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { comment: searchRegex },
        { userName: searchRegex }
      ];
    }

    // Status Filter
    if (status && status !== 'all') {
      if (status === 'APPROVED' || status === 'approved') {
        query.status = { $in: ['APPROVED', 'approved'] };
      } else if (status === 'PENDING' || status === 'pending') {
        query.status = { $in: ['PENDING', 'pending'] };
      } else if (status === 'REJECTED' || status === 'rejected' || status === 'hidden') {
        query.status = { $in: ['REJECTED', 'rejected', 'hidden'] };
      }
    }

    // Rating Filter (1 to 5)
    if (rating && rating !== 'all') {
      const numR = Number(rating);
      if (numR >= 1 && numR <= 5) {
        query.rating = numR;
      }
    }

    // Verified Purchase Filter
    if (verified === 'verified') {
      query.isVerifiedPurchase = true;
    } else if (verified === 'unverified') {
      query.isVerifiedPurchase = false;
    }

    // Whitelisted server-side sorting
    let sortOptions = { createdAt: -1 };
    switch (sort) {
      case 'oldest':
        sortOptions = { createdAt: 1 };
        break;
      case 'rating_high':
        sortOptions = { rating: -1, createdAt: -1 };
        break;
      case 'rating_low':
        sortOptions = { rating: 1, createdAt: -1 };
        break;
      case 'newest':
      default:
        sortOptions = { createdAt: -1 };
        break;
    }

    // Compute MongoDB Summary Metrics
    const totalReviewsPromise = Review.estimatedDocumentCount();
    const approvedReviewsPromise = Review.countDocuments({ status: { $in: ['APPROVED', 'approved'] } });
    const pendingReviewsPromise = Review.countDocuments({ status: { $in: ['PENDING', 'pending'] } });
    const rejectedReviewsPromise = Review.countDocuments({ status: { $in: ['REJECTED', 'rejected', 'hidden', 'HIDDEN'] } });
    const avgRatingPromise = Review.aggregate([
      { $match: { status: { $in: ['APPROVED', 'approved'] } } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);

    const [
      totalReviews,
      approvedReviews,
      pendingReviews,
      rejectedReviews,
      avgResult
    ] = await Promise.all([
      totalReviewsPromise,
      approvedReviewsPromise,
      pendingReviewsPromise,
      rejectedReviewsPromise,
      avgRatingPromise
    ]);

    const averageRating = avgResult.length > 0 ? Math.round(avgResult[0].avgRating * 10) / 10 : 4.5;

    const totalFiltered = await Review.countDocuments(query);
    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const reviews = await Review.find(query)
      .populate('product', 'name images ratings numReviews sku')
      .populate('user', 'name email mobile')
      .populate('moderatedBy', 'name email')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      reviews,
      summary: {
        totalReviews,
        pendingReviews,
        approvedReviews,
        rejectedReviews,
        averageRating
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages
      }
    });
  } catch (error) {
    console.error('getReviewsAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch reviews' });
  }
};

/**
 * Admin: Get Single Review Detail by ID
 * GET /api/admin/reviews/:id
 */
export const getReviewByIdAdmin = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate('product', 'name images ratings numReviews price sku')
      .populate('user', 'name email mobile')
      .populate('order', 'orderId orderStatus createdAt')
      .populate('moderatedBy', 'name email role');

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    return res.status(200).json({ success: true, review });
  } catch (error) {
    console.error('getReviewByIdAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Error fetching review detail' });
  }
};

/**
 * Admin: Approve Review
 * PATCH /api/admin/reviews/:id/approve
 */
export const approveReviewAdmin = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    review.status = 'APPROVED';
    review.moderatedBy = req.user?._id;
    review.moderatedAt = new Date();
    review.moderationReason = '';
    await review.save();

    // Recalculate Product average rating & numReviews
    await recalculateProductRating(review.product);

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'REVIEW_APPROVED',
        module: 'REVIEW_MANAGEMENT',
        details: `Approved ${review.rating}-star review for Product ID ${review.product}`
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Review approved successfully. Product rating updated.',
      review
    });
  } catch (error) {
    console.error('approveReviewAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to approve review' });
  }
};

/**
 * Admin: Reject Review
 * PATCH /api/admin/reviews/:id/reject
 */
export const rejectReviewAdmin = async (req, res) => {
  try {
    const { moderationReason = '' } = req.body;
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    review.status = 'REJECTED';
    review.moderationReason = String(moderationReason).trim();
    review.moderatedBy = req.user?._id;
    review.moderatedAt = new Date();
    await review.save();

    // Recalculate Product average rating & numReviews
    await recalculateProductRating(review.product);

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'REVIEW_REJECTED',
        module: 'REVIEW_MANAGEMENT',
        details: `Rejected review for Product ID ${review.product} (Reason: ${moderationReason || 'Policy Violation'})`
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Review rejected successfully. Product rating updated.',
      review
    });
  } catch (error) {
    console.error('rejectReviewAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to reject review' });
  }
};

/**
 * Admin: Delete Review
 * DELETE /api/admin/reviews/:id
 */
export const deleteReviewAdmin = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const productId = review.product;
    await Review.findByIdAndDelete(req.params.id);

    // Recalculate Product average rating & numReviews
    await recalculateProductRating(productId);

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'REVIEW_REMOVED',
        module: 'REVIEW_MANAGEMENT',
        details: `Deleted review record for Product ID ${productId}`
      });
    }

    return res.status(200).json({ success: true, message: 'Review removed successfully' });
  } catch (error) {
    console.error('deleteReviewAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to delete review' });
  }
};
