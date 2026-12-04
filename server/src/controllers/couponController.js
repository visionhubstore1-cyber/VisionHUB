
import Coupon from "../models/coupon.js";
import CouponUsage from "../models/couponUsage.js";

export const createCoupon = async (req, res, next) => {
    try {
        const {
            code,
            campaign,
            discountType,
            discountValue,
            minPurchase,
            maxDiscount,
            startDate,
            expiryDate,
            usageLimit
        } = req.body;

        if (
            !code ||
            !campaign ||
            !discountType ||
            !discountValue ||
            !startDate ||
            !expiryDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        if (!["Percentage", "Fixed"].includes(discountType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid discount type"
            });
        }

        if (discountType === "Percentage" && discountValue > 100) {
            return res.status(400).json({
                success: false,
                message: "Percentage discount cannot exceed 100"
            });
        }

        if (new Date(expiryDate) <= new Date(startDate)) {
            return res.status(400).json({
                success: false,
                message: "Expiry date must be after start date"
            });
        }

        const existingCoupon = await Coupon.findOne({
            code: code.trim().toUpperCase()
        });

        if (existingCoupon) {
            return res.status(400).json({
                success: false,
                message: "Coupon code already exists"
            });
        }

        const coupon = await Coupon.create({
            code,
            campaign,
            discountType,
            discountValue,
            minPurchase,
            maxDiscount,
            startDate,
            expiryDate,
            usageLimit
        });

        res.status(201).json({
            success: true,
            message: "Coupon created successfully",
            coupon
        });
    } catch (error) {
        next(error);
    }
};

export const getCoupons = async (req, res, next) => {
    try {
        const coupons = await Coupon.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            coupons
        });
    } catch (error) {
        next(error);
    }
};

export const updateCoupon = async (req, res, next) => {
    try {
        const { id } = req.params;

        const coupon = await Coupon.findByIdAndUpdate(
            id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Coupon not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Coupon updated successfully",
            coupon
        });
    } catch (error) {
        next(error);
    }
};

export const deleteCoupon = async (req, res, next) => {
    
    try {
        const { id } = req.params;

        const coupon = await Coupon.findByIdAndDelete(id);

        if (!coupon) {
            return res.status(404).json({
                success: false,
                message: "Coupon not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Coupon deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};



export const validateCoupon = async (req, res, next) => {
    try {
        const { code, subtotal } = req.body;

            if (
                !code ||
                !String(code).trim() ||
                !Number.isFinite(Number(subtotal)) ||
                Number(subtotal) <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Coupon code and valid subtotal are required"
                });
            }
            
            const coupon = await Coupon.findOne({
                code: String(code).trim().toUpperCase()
            });            

        if (!coupon || !coupon.isActive) {
            return res.status(400).json({
                success: false,
                message: "Invalid coupon code"
            });
        }

        const now = new Date();

        if (now < coupon.startDate || now > coupon.expiryDate) {

            return res.status(400).json({
                success: false,
                message: "Coupon is not currently valid"
            });
        }

        if (
            coupon.usageLimit !== null &&
            (coupon.usedCount + coupon.reservedCount) >= coupon.usageLimit
        ) {
            return res.status(400).json({
                success: false,
                message: "Coupon usage limit reached"
            });
        }

        const existingUsage = await CouponUsage.findOne({
            couponId: coupon._id,
            userId: req.user._id
        });

        if (existingUsage) {
            return res.status(400).json({
                success: false,
                message: existingUsage.status === "Used"
                    ? "You have already used this coupon"
                    : "You already have an order with this coupon pending payment"
            });
        }

        const orderSubtotal = Number(subtotal);

        if (orderSubtotal < coupon.minPurchase) {
            return res.status(400).json({
                success: false,
                message: `Minimum purchase amount is ₹${coupon.minPurchase}`
            });
        }

        let discount = 0;

        if (coupon.discountType === "Percentage") {
            discount = (orderSubtotal * coupon.discountValue) / 100;

            if (coupon.maxDiscount !== null) {
                discount = Math.min(discount, coupon.maxDiscount);
            }

        } else {
            discount = coupon.discountValue;
        }

        discount = Math.min(discount, orderSubtotal);

        return res.status(200).json({
            success: true,
            message: "Coupon applied successfully",
            couponCode: coupon.code,
            discount
        });
    } catch (error) {
        next(error);
    }
};


export const getAvailableCoupons = async (req, res, next) => {
    try {
        const subtotal = Number(req.query.subtotal);

        if (!Number.isFinite(subtotal) || subtotal <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid subtotal is required"
            });
        }

        const now = new Date();

        const usedCouponIds = await CouponUsage.distinct("couponId", {
            userId: req.user._id
        });

        const coupons = await Coupon.find({
            isActive: true,
            startDate: { $lte: now },
            expiryDate: { $gte: now },
            minPurchase: { $lte: subtotal },
            _id: { $nin: usedCouponIds },
            $or: [
                { usageLimit: null },
                {
                    $expr: {
                        $lt: [
                            {
                                $add: [
                                    "$usedCount",
                                    { $ifNull: ["$reservedCount", 0] }
                                ]
                            },
                            "$usageLimit"
                        ]
                    }
                }
            ]
        })
        .select("code campaign discountType discountValue minPurchase maxDiscount expiryDate")
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            coupons
        });
    } catch (error) {
        next(error);
    }
};