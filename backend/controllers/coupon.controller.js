import Coupon from '../models/coupon.model.js';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';

export const getCouponsAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, status, sort = 'newest' } = req.query;

    const query = {};

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { code: searchRegex },
        { description: searchRegex }
      ];
    }

    const now = new Date();

    // Summary calculations across database
    const allCoupons = await Coupon.find({});
    let totalCoupons = allCoupons.length;
    let activeCoupons = 0;
    let scheduledCoupons = 0;
    let expiredCoupons = 0;
    let disabledCoupons = 0;

    allCoupons.forEach((c) => {
      if (!c.isActive) {
        disabledCoupons++;
      } else if (now < new Date(c.startDate)) {
        scheduledCoupons++;
      } else if (now > new Date(c.expiryDate) || (c.usageLimit > 0 && c.timesUsed >= c.usageLimit)) {
        expiredCoupons++;
      } else {
        activeCoupons++;
      }
    });

    // Filter by status query if specified
    if (status && status !== 'all') {
      if (status === 'disabled') {
        query.isActive = false;
      } else if (status === 'scheduled') {
        query.isActive = true;
        query.startDate = { $gt: now };
      } else if (status === 'expired') {
        query.$or = [
          { expiryDate: { $lt: now } },
          { $and: [{ usageLimit: { $gt: 0 } }, { $expr: { $gte: ['$timesUsed', '$usageLimit'] } }] }
        ];
      } else if (status === 'active') {
        query.isActive = true;
        query.startDate = { $lte: now };
        query.expiryDate = { $gte: now };
      } else if (status === 'percentage') {
        query.discountType = { $in: ['PERCENTAGE', 'percentage'] };
      } else if (status === 'fixed') {
        query.discountType = { $in: ['FIXED', 'fixed'] };
      }
    }

    // Sort configuration
    let dbSort = { createdAt: -1 };
    if (sort === 'oldest') dbSort = { createdAt: 1 };
    else if (sort === 'code_asc') dbSort = { code: 1 };
    else if (sort === 'code_desc') dbSort = { code: -1 };
    else if (sort === 'highest_discount') dbSort = { discountValue: -1 };
    else if (sort === 'lowest_discount') dbSort = { discountValue: 1 };
    else if (sort === 'most_used') dbSort = { timesUsed: -1 };
    else if (sort === 'ending_soon') dbSort = { expiryDate: 1 };

    const total = await Coupon.countDocuments(query);
    const rawCoupons = await Coupon.find(query)
      .populate('applicableProducts', 'name sku price images')
      .populate('applicableCategories', 'name slug')
      .sort(dbSort)
      .skip(skip)
      .limit(limit)
      .lean();

    // Attach derived status
    const couponsWithStatus = rawCoupons.map((c) => {
      let derivedStatus = 'active';
      if (!c.isActive) derivedStatus = 'disabled';
      else if (now < new Date(c.startDate)) derivedStatus = 'scheduled';
      else if (now > new Date(c.expiryDate) || (c.usageLimit > 0 && c.timesUsed >= c.usageLimit)) derivedStatus = 'expired';

      return {
        ...c,
        derivedStatus
      };
    });

    res.status(200).json({
      success: true,
      summary: {
        totalCoupons,
        activeCoupons,
        scheduledCoupons,
        expiredCoupons,
        disabledCoupons
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      },
      coupons: couponsWithStatus
    });
  } catch (error) {
    console.error('getCouponsAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCouponByIdAdmin = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id)
      .populate('applicableProducts', 'name sku price images')
      .populate('applicableCategories', 'name slug')
      .lean();

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }

    res.status(200).json({ success: true, coupon });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createCouponAdmin = async (req, res) => {
  try {
    const {
      code,
      description,
      discountType = 'PERCENTAGE',
      discountValue,
      minOrderAmount = 0,
      maxDiscountAmount = 0,
      usageLimit = 0,
      perCustomerUsageLimit = 1,
      applicableProducts = [],
      applicableCategories = [],
      firstOrderOnly = false,
      startDate = new Date(),
      expiryDate,
      isActive = true
    } = req.body;

    if (!code || !code.trim()) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }

    const normalizedCode = code.trim().toUpperCase();

    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(400).json({ success: false, message: `Coupon code '${normalizedCode}' already exists` });
    }

    if (discountValue === undefined || discountValue === null || Number(discountValue) < 0) {
      return res.status(400).json({ success: false, message: 'Valid discount value is required' });
    }

    if (discountType.toUpperCase() === 'PERCENTAGE' && Number(discountValue) > 100) {
      return res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 100%' });
    }

    if (Number(minOrderAmount) < 0 || Number(maxDiscountAmount) < 0 || Number(usageLimit) < 0 || Number(perCustomerUsageLimit) < 0) {
      return res.status(400).json({ success: false, message: 'Values cannot be negative' });
    }

    if (!expiryDate) {
      return res.status(400).json({ success: false, message: 'Expiry / end date is required' });
    }

    const start = new Date(startDate);
    const end = new Date(expiryDate);
    if (end <= start) {
      return res.status(400).json({ success: false, message: 'Expiry date must be after start date' });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      description: description ? description.trim() : '',
      discountType: discountType.toUpperCase(),
      discountValue: Number(discountValue),
      minOrderAmount: Number(minOrderAmount),
      maxDiscountAmount: Number(maxDiscountAmount),
      usageLimit: Number(usageLimit),
      perCustomerUsageLimit: Number(perCustomerUsageLimit),
      applicableProducts: Array.isArray(applicableProducts) ? applicableProducts : [],
      applicableCategories: Array.isArray(applicableCategories) ? applicableCategories : [],
      firstOrderOnly: Boolean(firstOrderOnly),
      startDate: start,
      expiryDate: end,
      isActive: Boolean(isActive),
      createdBy: req.user._id
    });

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'COUPON_CREATED',
      module: 'COUPON_MANAGEMENT',
      details: `Created coupon code ${coupon.code} (${coupon.discountType} - ${coupon.discountValue})`
    });

    res.status(201).json({ success: true, message: 'Coupon created successfully', coupon });
  } catch (error) {
    console.error('createCouponAdmin Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateCouponAdmin = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      perCustomerUsageLimit,
      applicableProducts,
      applicableCategories,
      firstOrderOnly,
      startDate,
      expiryDate,
      isActive
    } = req.body;

    if (code && code.trim().toUpperCase() !== coupon.code) {
      const normalizedCode = code.trim().toUpperCase();
      const existing = await Coupon.findOne({ code: normalizedCode });
      if (existing) {
        return res.status(400).json({ success: false, message: `Coupon code '${normalizedCode}' already exists` });
      }
      coupon.code = normalizedCode;
    }

    if (description !== undefined) coupon.description = description.trim();
    if (discountType !== undefined) coupon.discountType = discountType.toUpperCase();
    if (discountValue !== undefined) {
      if (Number(discountValue) < 0) return res.status(400).json({ success: false, message: 'Discount value cannot be negative' });
      if ((discountType || coupon.discountType).toUpperCase() === 'PERCENTAGE' && Number(discountValue) > 100) {
        return res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 100%' });
      }
      coupon.discountValue = Number(discountValue);
    }

    if (minOrderAmount !== undefined) coupon.minOrderAmount = Number(minOrderAmount);
    if (maxDiscountAmount !== undefined) coupon.maxDiscountAmount = Number(maxDiscountAmount);
    if (usageLimit !== undefined) coupon.usageLimit = Number(usageLimit);
    if (perCustomerUsageLimit !== undefined) coupon.perCustomerUsageLimit = Number(perCustomerUsageLimit);
    if (applicableProducts !== undefined) coupon.applicableProducts = applicableProducts;
    if (applicableCategories !== undefined) coupon.applicableCategories = applicableCategories;
    if (firstOrderOnly !== undefined) coupon.firstOrderOnly = Boolean(firstOrderOnly);
    if (isActive !== undefined) coupon.isActive = Boolean(isActive);

    if (startDate) coupon.startDate = new Date(startDate);
    if (expiryDate) coupon.expiryDate = new Date(expiryDate);

    if (coupon.expiryDate <= coupon.startDate) {
      return res.status(400).json({ success: false, message: 'Expiry date must be after start date' });
    }

    coupon.updatedBy = req.user._id;
    await coupon.save();

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'COUPON_UPDATED',
      module: 'COUPON_MANAGEMENT',
      details: `Updated coupon code ${coupon.code}`
    });

    res.status(200).json({ success: true, message: 'Coupon updated successfully', coupon });
  } catch (error) {
    console.error('updateCouponAdmin Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

export const toggleCouponStatusAdmin = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });

    coupon.isActive = !coupon.isActive;
    coupon.updatedBy = req.user._id;
    await coupon.save();

    const action = coupon.isActive ? 'COUPON_ENABLED' : 'COUPON_DISABLED';
    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action,
      module: 'COUPON_MANAGEMENT',
      details: `Coupon ${coupon.code} status set to ${coupon.isActive ? 'Active' : 'Disabled'}`
    });

    res.status(200).json({
      success: true,
      message: `Coupon ${coupon.code} ${coupon.isActive ? 'enabled' : 'disabled'} successfully`,
      coupon
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteCouponAdmin = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });

    // Check historical usage
    const ordersWithCoupon = await Order.countDocuments({ couponCode: coupon.code });

    if (coupon.timesUsed > 0 || ordersWithCoupon > 0) {
      // Deactivate instead of hard delete to preserve historical order records
      coupon.isActive = false;
      coupon.updatedBy = req.user._id;
      await coupon.save();

      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'COUPON_DEACTIVATED',
        module: 'COUPON_MANAGEMENT',
        details: `Coupon ${coupon.code} was deactivated instead of deleted because it has ${coupon.timesUsed} recorded order usages.`
      });

      return res.status(200).json({
        success: true,
        message: `Coupon '${coupon.code}' has historical usages and was deactivated to protect historical order records.`,
        deactivated: true
      });
    }

    await Coupon.findByIdAndDelete(req.params.id);

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'COUPON_DELETED',
      module: 'COUPON_MANAGEMENT',
      details: `Deleted coupon code ${coupon.code}`
    });

    res.status(200).json({ success: true, message: `Coupon '${coupon.code}' deleted successfully` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
