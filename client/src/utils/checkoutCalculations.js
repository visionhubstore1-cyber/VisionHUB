export const calculateSubtotal = (orderItems) => {
    return orderItems.reduce(
        (total, item) =>
            total + (item.finalPrice ?? item.price) * item.quantity,
        0
    );
};

export const calculateDeliveryCharge = (subtotal, deliveryCharge) => {
    return subtotal > 0 && subtotal < 1000 ? deliveryCharge : 0;
};

export const calculateFinalAmount = (
    subtotal,
    deliveryCharge,
    discount
) => {
    return subtotal + deliveryCharge - discount;
};

export const calculateOriginalSubtotal = (orderItems) => {
    return orderItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );
};

export const calculateOfferDiscount = (orderItems) => {
    return orderItems.reduce(
        (total, item) =>
            total + (item.discountAmount || 0) * item.quantity,
        0
    );
};

export const calculateFinalDiscount = (couponDiscount, subtotal) => {
    return Math.min(couponDiscount, subtotal);
};