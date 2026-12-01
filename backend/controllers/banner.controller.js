import Banner from '../models/banner.model.js';
import AuditLog from '../models/auditLog.model.js';

// Helper to validate CTA link security
const isSafeLink = (url) => {
  if (!url) return true;
  const lower = url.trim().toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return false;
  }
  return true;
};

// @desc    Get active banners for customer homepage
// @route   GET /api/banners
// @access  Public
export const getBanners = async (req, res) => {
  try {
    const { placement = 'HOME_HERO' } = req.query;
    const now = new Date();

    const query = {
      isActive: true,
      $and: [
        { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: null }, { endDate: { $gte: now } }] }
      ]
    };

    if (placement && placement !== 'all') {
      query.placement = placement;
    }

    const banners = await Banner.find(query)
      .select('-createdBy -updatedBy')
      .sort({ displayOrder: 1, order: 1, createdAt: -1 })
      .lean();

    // Map aliases for customer frontend compatibility
    const formattedBanners = banners.map(b => ({
      ...b,
      image: b.desktopImage || b.image,
      ctaLink: b.ctaLink || b.targetUrl,
      targetUrl: b.ctaLink || b.targetUrl,
      displayOrder: b.displayOrder !== undefined ? b.displayOrder : b.order
    }));

    res.status(200).json({ success: true, count: formattedBanners.length, banners: formattedBanners });
  } catch (error) {
    console.error('getBanners Public Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all banners with search, filter, and metrics for Admin
// @route   GET /api/admin/banners
// @access  Private/Admin
export const getBannersAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, placement, status, sort = 'display_order_asc' } = req.query;

    const query = {};

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { subtitle: searchRegex },
        { description: searchRegex }
      ];
    }

    if (placement && placement !== 'all') {
      query.placement = placement;
    }

    const now = new Date();

    // Compute summary metrics across all records
    const allBanners = await Banner.find({});
    let totalBanners = allBanners.length;
    let activeBanners = 0;
    let scheduledBanners = 0;
    let expiredBanners = 0;
    let disabledBanners = 0;

    allBanners.forEach((b) => {
      if (!b.isActive) {
        disabledBanners++;
      } else if (b.startDate && now < new Date(b.startDate)) {
        scheduledBanners++;
      } else if (b.endDate && now > new Date(b.endDate)) {
        expiredBanners++;
      } else {
        activeBanners++;
      }
    });

    // Apply status filter if specified
    if (status && status !== 'all') {
      if (status === 'disabled') {
        query.isActive = false;
      } else if (status === 'scheduled') {
        query.isActive = true;
        query.startDate = { $gt: now };
      } else if (status === 'expired') {
        query.isActive = true;
        query.endDate = { $lt: now };
      } else if (status === 'active') {
        query.isActive = true;
        query.$and = [
          { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
          { $or: [{ endDate: null }, { endDate: { $gte: now } }] }
        ];
      }
    }

    // Determine sort
    let dbSort = { displayOrder: 1, order: 1, createdAt: -1 };
    if (sort === 'display_order_desc') dbSort = { displayOrder: -1, order: -1, createdAt: -1 };
    else if (sort === 'newest') dbSort = { createdAt: -1 };
    else if (sort === 'oldest') dbSort = { createdAt: 1 };
    else if (sort === 'title_asc') dbSort = { title: 1 };
    else if (sort === 'title_desc') dbSort = { title: -1 };

    const total = await Banner.countDocuments(query);
    const rawBanners = await Banner.find(query)
      .sort(dbSort)
      .skip(skip)
      .limit(limit)
      .lean();

    const bannersWithStatus = rawBanners.map((b) => {
      let derivedStatus = 'active';
      if (!b.isActive) derivedStatus = 'disabled';
      else if (b.startDate && now < new Date(b.startDate)) derivedStatus = 'scheduled';
      else if (b.endDate && now > new Date(b.endDate)) derivedStatus = 'expired';

      return {
        ...b,
        derivedStatus
      };
    });

    res.status(200).json({
      success: true,
      summary: {
        totalBanners,
        activeBanners,
        scheduledBanners,
        expiredBanners,
        disabledBanners
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      },
      banners: bannersWithStatus
    });
  } catch (error) {
    console.error('getBannersAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single banner by ID
// @route   GET /api/admin/banners/:id
// @access  Private/Admin
export const getBannerByIdAdmin = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id).lean();
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }

    res.status(200).json({ success: true, banner });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new promotional banner
// @route   POST /api/admin/banners
// @access  Private/Admin
export const createBannerAdmin = async (req, res) => {
  try {
    const {
      title,
      subtitle = '',
      description = '',
      badge = '',
      desktopImage,
      image,
      mobileImage = '',
      imageAlt = '',
      ctaText = 'Shop Now',
      ctaLink = '/shop',
      targetUrl,
      destinationType = 'Shop',
      destinationValue = '/shop',
      secondaryCtaText = '',
      secondaryCtaLink = '',
      displayOrder = 0,
      order,
      placement = 'HOME_HERO',
      startDate = null,
      endDate = null,
      isActive = true,
      openInNewTab = false
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Banner title is required' });
    }

    const finalDesktopImage = desktopImage || image;
    if (!finalDesktopImage || !finalDesktopImage.trim()) {
      return res.status(400).json({ success: false, message: 'Desktop banner image URL is required' });
    }

    const finalCtaLink = ctaLink || targetUrl || '/shop';
    if (!isSafeLink(finalCtaLink) || !isSafeLink(secondaryCtaLink)) {
      return res.status(400).json({ success: false, message: 'Invalid or unsafe CTA link protocol' });
    }

    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ success: false, message: 'Expiry date must be after start date' });
    }

    const finalOrder = displayOrder !== undefined ? Number(displayOrder) : (order !== undefined ? Number(order) : 0);

    const banner = await Banner.create({
      title: title.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      badge: badge.trim(),
      desktopImage: finalDesktopImage.trim(),
      image: finalDesktopImage.trim(),
      mobileImage: mobileImage ? mobileImage.trim() : '',
      imageAlt: imageAlt ? imageAlt.trim() : `${title.trim()} - Gaya Jii Mart`,
      ctaText: ctaText ? ctaText.trim() : 'Shop Now',
      ctaLink: finalCtaLink.trim(),
      targetUrl: finalCtaLink.trim(),
      destinationType,
      destinationValue: destinationValue.trim(),
      secondaryCtaText: secondaryCtaText ? secondaryCtaText.trim() : '',
      secondaryCtaLink: secondaryCtaLink ? secondaryCtaLink.trim() : '',
      displayOrder: finalOrder,
      order: finalOrder,
      placement,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      isActive: Boolean(isActive),
      openInNewTab: Boolean(openInNewTab),
      createdBy: req.user._id
    });

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'BANNER_CREATED',
      module: 'BANNER_MANAGEMENT',
      details: `Created hero banner '${banner.title}' (Placement: ${banner.placement})`
    });

    res.status(201).json({ success: true, message: 'Banner created successfully', banner });
  } catch (error) {
    console.error('createBannerAdmin Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update existing banner
// @route   PUT /api/admin/banners/:id
// @access  Private/Admin
export const updateBannerAdmin = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      return res.status(404).json({ success: false, message: 'Banner not found' });
    }

    const {
      title,
      subtitle,
      description,
      badge,
      desktopImage,
      image,
      mobileImage,
      imageAlt,
      ctaText,
      ctaLink,
      targetUrl,
      destinationType,
      destinationValue,
      secondaryCtaText,
      secondaryCtaLink,
      displayOrder,
      order,
      placement,
      startDate,
      endDate,
      isActive,
      openInNewTab
    } = req.body;

    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ success: false, message: 'Banner title cannot be empty' });
      banner.title = title.trim();
    }

    const finalImage = desktopImage || image;
    if (finalImage !== undefined) {
      if (!finalImage.trim()) return res.status(400).json({ success: false, message: 'Desktop image URL cannot be empty' });
      banner.desktopImage = finalImage.trim();
      banner.image = finalImage.trim();
    }

    if (mobileImage !== undefined) banner.mobileImage = mobileImage.trim();
    if (imageAlt !== undefined) banner.imageAlt = imageAlt.trim();
    if (subtitle !== undefined) banner.subtitle = subtitle.trim();
    if (description !== undefined) banner.description = description.trim();
    if (badge !== undefined) banner.badge = badge.trim();
    if (ctaText !== undefined) banner.ctaText = ctaText.trim();

    const finalCtaLink = ctaLink || targetUrl;
    if (finalCtaLink !== undefined) {
      if (!isSafeLink(finalCtaLink)) return res.status(400).json({ success: false, message: 'Invalid or unsafe CTA link protocol' });
      banner.ctaLink = finalCtaLink.trim();
      banner.targetUrl = finalCtaLink.trim();
    }

    if (destinationType !== undefined) banner.destinationType = destinationType;
    if (destinationValue !== undefined) banner.destinationValue = destinationValue.trim();

    if (secondaryCtaLink !== undefined) {
      if (!isSafeLink(secondaryCtaLink)) return res.status(400).json({ success: false, message: 'Invalid or unsafe secondary CTA link protocol' });
      banner.secondaryCtaLink = secondaryCtaLink.trim();
    }
    if (secondaryCtaText !== undefined) banner.secondaryCtaText = secondaryCtaText.trim();

    const finalOrder = displayOrder !== undefined ? Number(displayOrder) : (order !== undefined ? Number(order) : undefined);
    if (finalOrder !== undefined) {
      banner.displayOrder = finalOrder;
      banner.order = finalOrder;
    }

    if (placement !== undefined) banner.placement = placement;
    if (isActive !== undefined) banner.isActive = Boolean(isActive);
    if (openInNewTab !== undefined) banner.openInNewTab = Boolean(openInNewTab);

    if (startDate !== undefined) banner.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) banner.endDate = endDate ? new Date(endDate) : null;

    if (banner.startDate && banner.endDate && banner.endDate <= banner.startDate) {
      return res.status(400).json({ success: false, message: 'Expiry date must be after start date' });
    }

    banner.updatedBy = req.user._id;
    await banner.save();

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'BANNER_UPDATED',
      module: 'BANNER_MANAGEMENT',
      details: `Updated banner '${banner.title}'`
    });

    res.status(200).json({ success: true, message: 'Banner updated successfully', banner });
  } catch (error) {
    console.error('updateBannerAdmin Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Toggle banner active / disabled status
// @route   PATCH /api/admin/banners/:id/status
// @access  Private/Admin
export const toggleBannerStatusAdmin = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Banner not found' });

    banner.isActive = !banner.isActive;
    banner.updatedBy = req.user._id;
    await banner.save();

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'BANNER_STATUS_CHANGED',
      module: 'BANNER_MANAGEMENT',
      details: `Banner '${banner.title}' status set to ${banner.isActive ? 'Active' : 'Disabled'}`
    });

    res.status(200).json({
      success: true,
      message: `Banner status set to ${banner.isActive ? 'Active' : 'Disabled'}`,
      banner
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete banner
// @route   DELETE /api/admin/banners/:id
// @access  Private/Admin
export const deleteBannerAdmin = async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Banner not found' });

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'BANNER_DELETED',
      module: 'BANNER_MANAGEMENT',
      details: `Deleted banner '${banner.title}'`
    });

    res.status(200).json({ success: true, message: 'Banner deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
