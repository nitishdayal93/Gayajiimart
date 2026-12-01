import Address from '../models/address.model.js';

export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
    res.status(200).json({ success: true, count: addresses.length, addresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createAddress = async (req, res) => {
  try {
    const { fullName, phone, pincode, addressLine, areaLandmark, city, district, state, addressType, isDefault, latitude, longitude } = req.body;

    if (!fullName || !phone || !pincode || !addressLine || !areaLandmark) {
      return res.status(400).json({ success: false, message: 'Full name, mobile number, pincode, address line, and area landmark are required' });
    }

    if (!/^[6-9]\d{9}$/.test(String(phone).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number (starts with 6-9)' });
    }

    if (!/^\d{6}$/.test(String(pincode).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit Indian PIN code' });
    }

    if (isDefault) {
      await Address.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const count = await Address.countDocuments({ user: req.user._id });
    const address = await Address.create({
      user: req.user._id,
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      pincode: String(pincode).trim(),
      addressLine: String(addressLine).trim(),
      areaLandmark: String(areaLandmark).trim(),
      city: city ? String(city).trim() : 'Gaya',
      district: district ? String(district).trim() : 'Gaya',
      state: state ? String(state).trim() : 'Bihar',
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
      addressType: addressType || 'HOME',
      isDefault: count === 0 ? true : Boolean(isDefault)
    });

    res.status(201).json({ success: true, message: 'Address saved successfully', address });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const { fullName, phone, pincode, addressLine, areaLandmark, city, district, state, addressType, isDefault, latitude, longitude } = req.body;

    if (phone && !/^[6-9]\d{9}$/.test(String(phone).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number' });
    }

    if (pincode && !/^\d{6}$/.test(String(pincode).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit Indian PIN code' });
    }

    if (isDefault) {
      await Address.updateMany({ user: req.user._id }, { isDefault: false });
    }

    const updateData = {};
    if (fullName) updateData.fullName = String(fullName).trim();
    if (phone) updateData.phone = String(phone).trim();
    if (pincode) updateData.pincode = String(pincode).trim();
    if (addressLine) updateData.addressLine = String(addressLine).trim();
    if (areaLandmark) updateData.areaLandmark = String(areaLandmark).trim();
    if (city) updateData.city = String(city).trim();
    if (district) updateData.district = String(district).trim();
    if (state) updateData.state = String(state).trim();
    if (latitude !== undefined) updateData.latitude = Number(latitude);
    if (longitude !== undefined) updateData.longitude = Number(longitude);
    if (addressType) updateData.addressType = addressType;
    if (isDefault !== undefined) updateData.isDefault = Boolean(isDefault);

    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!address) return res.status(404).json({ success: false, message: 'Address not found' });
    res.status(200).json({ success: true, message: 'Address updated successfully', address });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isDefault: true },
      { new: true }
    );
    if (!address) return res.status(404).json({ success: false, message: 'Address not found' });
    res.status(200).json({ success: true, message: 'Default address set successfully', address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!address) return res.status(404).json({ success: false, message: 'Address not found' });

    // If deleted address was default, set first remaining address as default
    if (address.isDefault) {
      const remaining = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
      if (remaining) {
        remaining.isDefault = true;
        await remaining.save();
      }
    }

    res.status(200).json({ success: true, message: 'Address deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
