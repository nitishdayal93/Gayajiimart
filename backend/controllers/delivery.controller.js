import DeliveryArea from '../models/deliveryArea.model.js';
import AuditLog from '../models/auditLog.model.js';
import { checkDeliveryAvailability } from '../services/delivery.service.js';

/**
 * Public Endpoint: Check Pincode Serviceability & Calculate Delivery Charge
 * GET /api/delivery/check?pincode=823001&orderAmount=499
 * GET /api/delivery/check/:pincode
 */
export const checkPincodeServiceable = async (req, res) => {
  try {
    const pincode = req.query.pincode || req.params.pincode || '';
    const orderAmount = req.query.orderAmount ? Number(req.query.orderAmount) : 0;
    const lat = req.query.lat ? Number(req.query.lat) : undefined;
    const lng = req.query.lng ? Number(req.query.lng) : undefined;

    const result = await checkDeliveryAvailability({ pincode, orderAmount, lat, lng });

    if (!result.serviceable) {
      return res.status(200).json({
        success: false,
        isServiceable: false,
        serviceable: false,
        pincode: result.pincode,
        message: result.message || 'Delivery currently unavailable at this pincode.'
      });
    }

    return res.status(200).json({
      success: true,
      isServiceable: true,
      serviceable: true,
      pincode: result.pincode,
      area: result.area,
      city: result.city,
      district: result.district,
      state: result.state,
      country: result.country,
      deliveryCharge: result.deliveryCharge,
      standardDeliveryCharge: result.standardDeliveryCharge,
      freeDeliveryAbove: result.freeDeliveryAbove,
      minimumOrderValue: result.minimumOrderValue,
      minOrderMet: result.minOrderMet,
      estimatedDeliveryMinDays: result.estimatedDeliveryMinDays,
      estimatedDeliveryMaxDays: result.estimatedDeliveryMaxDays,
      estimatedDays: result.estimatedDays,
      available: result.available,
      distanceKm: result.distanceKm,
      radiusKm: result.radiusKm,
      message: result.message
    });
  } catch (error) {
    console.error('checkPincodeServiceable error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to check PIN code' });
  }
};

/**
 * Admin: Get List of Delivery Areas with Search, Filters, Sorting & Pagination
 * GET /api/admin/delivery or GET /api/delivery/admin
 */
export const getDeliveryAreasAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, status, state, city, sort = 'newest' } = req.query;

    const query = {};

    // Search across pincode, areaName, city, district, state
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { pincode: searchRegex },
        { areaName: searchRegex },
        { city: searchRegex },
        { district: searchRegex },
        { state: searchRegex }
      ];
    }

    // Status filter
    if (status === 'serviceable') {
      query.$or = [{ isServiceable: true }, { isActive: true }];
    } else if (status === 'non-serviceable' || status === 'inactive') {
      query.isServiceable = false;
      query.isActive = false;
    }

    // Region filters
    if (state && state.trim() !== '' && state !== 'all') {
      query.state = new RegExp(`^${state.trim()}$`, 'i');
    }
    if (city && city.trim() !== '' && city !== 'all') {
      query.city = new RegExp(`^${city.trim()}$`, 'i');
    }

    // Whitelisted server-side sorting
    let sortOptions = { createdAt: -1 };
    switch (sort) {
      case 'oldest':
        sortOptions = { createdAt: 1 };
        break;
      case 'pincode_asc':
        sortOptions = { pincode: 1 };
        break;
      case 'pincode_desc':
        sortOptions = { pincode: -1 };
        break;
      case 'area_asc':
        sortOptions = { areaName: 1 };
        break;
      case 'area_desc':
        sortOptions = { areaName: -1 };
        break;
      case 'city_asc':
        sortOptions = { city: 1 };
        break;
      case 'charge_asc':
        sortOptions = { deliveryCharge: 1 };
        break;
      case 'charge_desc':
        sortOptions = { deliveryCharge: -1 };
        break;
      case 'newest':
      default:
        sortOptions = { createdAt: -1 };
        break;
    }

    // MongoDB real statistics calculation
    const allAreas = await DeliveryArea.find({});
    const totalAreas = allAreas.length;
    let serviceableCount = 0;
    let nonServiceableCount = 0;

    allAreas.forEach((area) => {
      if (area.isServiceable || area.isActive) {
        serviceableCount++;
      } else {
        nonServiceableCount++;
      }
    });

    const totalFiltered = await DeliveryArea.countDocuments(query);
    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const areas = await DeliveryArea.find(query)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      areas,
      summary: {
        totalAreas,
        serviceableCount,
        nonServiceableCount
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages
      }
    });
  } catch (error) {
    console.error('getDeliveryAreasAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch delivery areas' });
  }
};

/**
 * Admin: Get Single Delivery Area by ID
 * GET /api/admin/delivery/:id or GET /api/delivery/admin/:id
 */
export const getDeliveryAreaByIdAdmin = async (req, res) => {
  try {
    const area = await DeliveryArea.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!area) {
      return res.status(404).json({ success: false, message: 'Delivery area not found' });
    }

    return res.status(200).json({ success: true, area });
  } catch (error) {
    console.error('getDeliveryAreaByIdAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Error fetching delivery area' });
  }
};

/**
 * Admin: Create New Delivery Area
 * POST /api/admin/delivery or POST /api/delivery/admin
 */
export const createDeliveryAreaAdmin = async (req, res) => {
  try {
    const {
      pincode,
      areaName,
      area,
      city = 'Gaya',
      district = 'Gaya',
      state = 'Bihar',
      country = 'India',
      isServiceable = true,
      deliveryCharge = 30,
      freeDeliveryAbove = 499,
      minimumOrderValue = 0,
      estimatedDeliveryMinDays = 1,
      estimatedDeliveryMaxDays = 2
    } = req.body;

    const cleanPincode = String(pincode || '').trim();
    const finalAreaName = String(areaName || area || '').trim();

    // 6-digit numeric PIN validation
    if (!cleanPincode || !/^\d{6}$/.test(cleanPincode)) {
      return res.status(400).json({ success: false, message: 'PIN code must be a 6-digit numeric string (e.g. 823001)' });
    }

    if (!finalAreaName) {
      return res.status(400).json({ success: false, message: 'Area/locality name is required' });
    }

    // Check PIN uniqueness
    const existing = await DeliveryArea.findOne({ pincode: cleanPincode });
    if (existing) {
      return res.status(400).json({ success: false, message: `PIN code '${cleanPincode}' already exists` });
    }

    const numCharge = Number(deliveryCharge);
    const numFreeAbove = Number(freeDeliveryAbove);
    const numMinOrder = Number(minimumOrderValue);
    const numMinDays = Number(estimatedDeliveryMinDays);
    const numMaxDays = Number(estimatedDeliveryMaxDays);

    if (numCharge < 0 || numFreeAbove < 0 || numMinOrder < 0 || numMinDays < 0 || numMaxDays < 0) {
      return res.status(400).json({ success: false, message: 'Numeric values cannot be negative' });
    }

    if (numMaxDays < numMinDays) {
      return res.status(400).json({ success: false, message: 'Maximum delivery days cannot be less than minimum delivery days' });
    }

    const newArea = await DeliveryArea.create({
      pincode: cleanPincode,
      areaName: finalAreaName,
      city: String(city).trim() || 'Gaya',
      district: String(district).trim() || 'Gaya',
      state: String(state).trim() || 'Bihar',
      country: String(country).trim() || 'India',
      isServiceable: Boolean(isServiceable),
      isActive: Boolean(isServiceable),
      deliveryCharge: numCharge,
      freeDeliveryAbove: numFreeAbove,
      minFreeDeliveryAmount: numFreeAbove,
      minimumOrderValue: numMinOrder,
      estimatedDeliveryMinDays: numMinDays,
      estimatedDeliveryMaxDays: numMaxDays,
      createdBy: req.user?._id,
      updatedBy: req.user?._id
    });

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'DELIVERY_AREA_CREATED',
        module: 'DELIVERY_MANAGEMENT',
        details: `Created delivery area for PIN ${newArea.pincode} (${newArea.areaName}, ${newArea.city})`
      });
    }

    return res.status(201).json({ success: true, message: 'Delivery area created successfully', area: newArea });
  } catch (error) {
    console.error('createDeliveryAreaAdmin Error:', error);
    return res.status(400).json({ success: false, message: error.message || 'Failed to create delivery area' });
  }
};

/**
 * Admin: Update Delivery Area
 * PUT /api/admin/delivery/:id or PUT /api/delivery/admin/:id
 */
export const updateDeliveryAreaAdmin = async (req, res) => {
  try {
    const area = await DeliveryArea.findById(req.params.id);
    if (!area) {
      return res.status(404).json({ success: false, message: 'Delivery area not found' });
    }

    const {
      pincode,
      areaName,
      area: areaAlias,
      city,
      district,
      state,
      country,
      isServiceable,
      deliveryCharge,
      freeDeliveryAbove,
      minimumOrderValue,
      estimatedDeliveryMinDays,
      estimatedDeliveryMaxDays
    } = req.body;

    if (pincode !== undefined) {
      const cleanPincode = String(pincode).trim();
      if (!/^\d{6}$/.test(cleanPincode)) {
        return res.status(400).json({ success: false, message: 'PIN code must be a 6-digit numeric string' });
      }
      if (cleanPincode !== area.pincode) {
        const existing = await DeliveryArea.findOne({ pincode: cleanPincode });
        if (existing) {
          return res.status(400).json({ success: false, message: `PIN code '${cleanPincode}' is already registered` });
        }
        area.pincode = cleanPincode;
      }
    }

    const finalAreaName = areaName !== undefined ? areaName : areaAlias !== undefined ? areaAlias : area.areaName;
    if (finalAreaName) area.areaName = String(finalAreaName).trim();
    if (city !== undefined) area.city = String(city).trim();
    if (district !== undefined) area.district = String(district).trim();
    if (state !== undefined) area.state = String(state).trim();
    if (country !== undefined) area.country = String(country).trim();

    if (isServiceable !== undefined) {
      area.isServiceable = Boolean(isServiceable);
      area.isActive = Boolean(isServiceable);
    }

    if (deliveryCharge !== undefined) {
      if (Number(deliveryCharge) < 0) return res.status(400).json({ success: false, message: 'Delivery charge cannot be negative' });
      area.deliveryCharge = Number(deliveryCharge);
    }

    if (freeDeliveryAbove !== undefined) {
      if (Number(freeDeliveryAbove) < 0) return res.status(400).json({ success: false, message: 'Free delivery threshold cannot be negative' });
      area.freeDeliveryAbove = Number(freeDeliveryAbove);
      area.minFreeDeliveryAmount = Number(freeDeliveryAbove);
    }

    if (minimumOrderValue !== undefined) {
      if (Number(minimumOrderValue) < 0) return res.status(400).json({ success: false, message: 'Minimum order value cannot be negative' });
      area.minimumOrderValue = Number(minimumOrderValue);
    }

    if (estimatedDeliveryMinDays !== undefined) {
      if (Number(estimatedDeliveryMinDays) < 0) return res.status(400).json({ success: false, message: 'Minimum delivery days cannot be negative' });
      area.estimatedDeliveryMinDays = Number(estimatedDeliveryMinDays);
    }

    if (estimatedDeliveryMaxDays !== undefined) {
      if (Number(estimatedDeliveryMaxDays) < 0) return res.status(400).json({ success: false, message: 'Maximum delivery days cannot be negative' });
      area.estimatedDeliveryMaxDays = Number(estimatedDeliveryMaxDays);
    }

    if (area.estimatedDeliveryMaxDays < area.estimatedDeliveryMinDays) {
      return res.status(400).json({ success: false, message: 'Maximum delivery days cannot be less than minimum delivery days' });
    }

    area.updatedBy = req.user?._id;
    await area.save();

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'DELIVERY_AREA_UPDATED',
        module: 'DELIVERY_MANAGEMENT',
        details: `Updated delivery area for PIN ${area.pincode} (${area.areaName})`
      });
    }

    return res.status(200).json({ success: true, message: 'Delivery area updated successfully', area });
  } catch (error) {
    console.error('updateDeliveryAreaAdmin Error:', error);
    return res.status(400).json({ success: false, message: error.message || 'Failed to update delivery area' });
  }
};

/**
 * Admin: Toggle Serviceability Status
 * PATCH /api/admin/delivery/:id/status or PATCH /api/delivery/admin/:id/status
 */
export const toggleDeliveryAreaStatusAdmin = async (req, res) => {
  try {
    const area = await DeliveryArea.findById(req.params.id);
    if (!area) {
      return res.status(404).json({ success: false, message: 'Delivery area not found' });
    }

    const newStatus = req.body.isServiceable !== undefined ? Boolean(req.body.isServiceable) : !area.isServiceable;
    area.isServiceable = newStatus;
    area.isActive = newStatus;
    area.updatedBy = req.user?._id;

    await area.save();

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'DELIVERY_AREA_STATUS_CHANGED',
        module: 'DELIVERY_MANAGEMENT',
        details: `Changed serviceability of PIN ${area.pincode} (${area.areaName}) to ${newStatus ? 'Serviceable' : 'Non-Serviceable'}`
      });
    }

    return res.status(200).json({
      success: true,
      message: `Delivery area for PIN ${area.pincode} is now ${newStatus ? 'Serviceable' : 'Non-Serviceable'}`,
      area
    });
  } catch (error) {
    console.error('toggleDeliveryAreaStatusAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to toggle status' });
  }
};

/**
 * Admin: Delete / Deactivate Delivery Area
 * DELETE /api/admin/delivery/:id or DELETE /api/delivery/admin/:id
 */
export const deleteDeliveryAreaAdmin = async (req, res) => {
  try {
    const area = await DeliveryArea.findById(req.params.id);
    if (!area) {
      return res.status(404).json({ success: false, message: 'Delivery area not found' });
    }

    const pincode = area.pincode;
    const areaName = area.areaName;

    await DeliveryArea.findByIdAndDelete(req.params.id);

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'DELIVERY_AREA_DELETED',
        module: 'DELIVERY_MANAGEMENT',
        details: `Deleted delivery area configuration for PIN ${pincode} (${areaName})`
      });
    }

    return res.status(200).json({ success: true, message: `Delivery area ${pincode} deleted successfully` });
  } catch (error) {
    console.error('deleteDeliveryAreaAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to delete delivery area' });
  }
};
