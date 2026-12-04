
const calculateOfferPrice = (sellingPrice, applicableOffers = []) => {
    if (!applicableOffers.length) {
        return {
            sellingPrice,
            discountPercentage: 0,
            discountAmount: 0,
            finalPrice: sellingPrice,
            appliedOffer: null
        };
    }

    const bestOffer = applicableOffers.reduce((highest, current) => {
        return current.discountPercentage > highest.discountPercentage
            ? current
            : highest;
    });

    const discountAmount =
        (sellingPrice * bestOffer.discountPercentage) / 100;

    const finalPrice = sellingPrice - discountAmount;

    return {
        sellingPrice,
        discountPercentage: bestOffer.discountPercentage,
        discountAmount,
        finalPrice,
        appliedOffer: bestOffer
    };
};

export default calculateOfferPrice;
