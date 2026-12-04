export const validateAddress = (address) => {
  const errors = {};

  if (!/^[A-Za-z ]{2,80}$/.test(address.recipientName.trim())) {
    errors.recipientName = 'Enter a valid recipient name.';
  }

  if (!/^[6-9][0-9]{9}$/.test(address.phone.trim())) {
    errors.phone = 'Enter a valid 10-digit mobile number.';
  }

  if (
    address.addressLine.trim().length < 5 ||
    address.addressLine.trim().length > 200 ||
    !/^[A-Za-z0-9\s,./#-]+$/.test(address.addressLine.trim())
  ) {
    errors.addressLine = 'Enter a valid address.';
  }

  if (!/^[A-Za-z -]{2,60}$/.test(address.city.trim())) {
    errors.city = 'Enter a valid city name.';
  }

  if (!/^[A-Za-z -]{2,60}$/.test(address.state.trim())) {
    errors.state = 'Enter a valid state name.';
  }

  if (!/^[1-9][0-9]{5}$/.test(address.postalCode.trim())) {
    errors.postalCode = 'Enter a valid 6-digit PIN code.';
  }

  if (!address.country.trim()) {
    errors.country = 'Country is required.';
  }

  return errors;
};