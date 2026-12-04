
import User from '../models/user.js';

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const addAddress = async (req, res, next) => {
  try {
    const {
      recipientName,
      phone,
      addressLine,
      city,
      state,
      postalCode,
      country,
      addressType,
      isDefault,
    } = req.body;

    if (
      !recipientName?.trim() ||
      !phone?.trim() ||
      !addressLine?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !postalCode?.trim()
    ) {
      throw createHttpError(400, 'Please fill all required address fields.');
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    const shouldBeDefault = isDefault === true || user.addresses.length === 0;

    if (shouldBeDefault) {
      user.addresses.forEach((address) => {
        address.isDefault = false;
      });
    }

    user.addresses.push({
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      addressLine: addressLine.trim(),
      city: city.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      country: country?.trim() || 'India',
      addressType: addressType || 'Home',
      isDefault: shouldBeDefault,
    });

    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Address added successfully.',
      addresses: user.addresses,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAddresses = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    return res.status(200).json({
      success: true,
      addresses: user.addresses,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAddress = async (req, res, next) => {
  try {
    const {
      recipientName,
      phone,
      addressLine,
      city,
      state,
      postalCode,
      country,
      addressType,
      isDefault,
    } = req.body;

    if (
      !recipientName?.trim() ||
      !phone?.trim() ||
      !addressLine?.trim() ||
      !city?.trim() ||
      !state?.trim() ||
      !postalCode?.trim()
    ) {
      throw createHttpError(400, 'Please fill all required address fields.');
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    const address = user.addresses.id(req.params.addressId);

    if (!address) {
      throw createHttpError(404, 'Address not found.');
    }

    if (isDefault === true) {
      user.addresses.forEach((item) => {
        item.isDefault = false;
      });
    }

    address.recipientName = recipientName.trim();
    address.phone = phone.trim();
    address.addressLine = addressLine.trim();
    address.city = city.trim();
    address.state = state.trim();
    address.postalCode = postalCode.trim();
    address.country = country?.trim() || 'India';
    address.addressType = addressType || 'Home';
    address.isDefault = isDefault === true;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Address updated successfully.',
      addresses: user.addresses,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    const address = user.addresses.id(req.params.addressId);

    if (!address) {
      throw createHttpError(404, 'Address not found.');
    }

    const wasDefault = address.isDefault;

    address.deleteOne();

    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Address deleted successfully.',
      addresses: user.addresses,
    });
  } catch (error) {
    return next(error);
  }
};

export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    const address = user.addresses.id(req.params.addressId);

    if (!address) {
      throw createHttpError(404, 'Address not found.');
    }

    user.addresses.forEach((item) => {
      item.isDefault = item._id.equals(address._id);
    });

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Default address updated successfully.',
      addresses: user.addresses,
    });
  } catch (error) {
    return next(error);
  }
};