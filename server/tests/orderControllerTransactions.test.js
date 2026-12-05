
import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";

const mocks = vi.hoisted(() => ({
    orderFindOne: vi.fn(),
    orderFindById: vi.fn(),
    orderSave: vi.fn(),
    productFindOne: vi.fn(),
    productFindById: vi.fn(),
    productUpdateOne: vi.fn(),
    cartFindOne: vi.fn(),
    cartUpdateOne: vi.fn(),
    offerFind: vi.fn(),
    couponFindOne: vi.fn(),
    couponFindOneAndUpdate: vi.fn(),
    couponUpdateOne: vi.fn(),
    couponUsageFindOne: vi.fn(),
    couponUsageCreate: vi.fn(),
    couponUsageFindOneAndDelete: vi.fn(),
    stockAdjustmentFindOne: vi.fn(),
    stockAdjustmentCreate: vi.fn(),
    debitWallet: vi.fn(),
    creditWallet: vi.fn(),
    decreaseStock: vi.fn(),
    calculateOfferPrice: vi.fn()
}));

vi.mock("../src/models/order.js", () => ({
    default: Object.assign(
        vi.fn(function (data) {
            Object.assign(this, data);
            this._id = "507f1f77bcf86cd799439014";
            this.save = mocks.orderSave;
        }),
        {
            findOne: mocks.orderFindOne,
            findById: mocks.orderFindById
        }
    )
}));

vi.mock("../src/models/products.js", () => ({
    default: {
        findOne: mocks.productFindOne,
        findById: mocks.productFindById,
        updateOne: mocks.productUpdateOne
    }
}));

vi.mock("../src/models/cart.js", () => ({
    default: {
        findOne: mocks.cartFindOne,
        updateOne: mocks.cartUpdateOne
    }
}));

vi.mock("../src/models/user.js", () => ({
    default: {}
}));

vi.mock("../src/models/coupon.js", () => ({
    default: {
        findOne: mocks.couponFindOne,
        findOneAndUpdate: mocks.couponFindOneAndUpdate,
        updateOne: mocks.couponUpdateOne
    }
}));

vi.mock("../src/models/offer.js", () => ({
    default: {
        find: mocks.offerFind
    }
}));

vi.mock("../src/models/couponUsage.js", () => ({
    default: {
        findOne: mocks.couponUsageFindOne,
        create: mocks.couponUsageCreate,
        findOneAndDelete: mocks.couponUsageFindOneAndDelete
    }
}));

vi.mock("../src/models/StockAdjustment.js", () => ({
    default: {
        findOne: mocks.stockAdjustmentFindOne,
        create: mocks.stockAdjustmentCreate
    }
}));

vi.mock("../src/utils/calculateOfferPrice.js", () => ({
    default: mocks.calculateOfferPrice
}));

vi.mock("../src/services/walletService.js", () => ({
    debitWallet: mocks.debitWallet,
    creditWallet: mocks.creditWallet
}));

vi.mock("../src/controllers/productController.js", () => ({
    decreaseStock: mocks.decreaseStock
}));

import {
    createOrder,
    updateOrderStatus,
    cancelOrder,
    updateReturnStatus
} from "../src/controllers/orderController.js";

const orderId = "507f1f77bcf86cd799439011";
const itemId = "507f1f77bcf86cd799439012";
const userId = "507f1f77bcf86cd799439013";
const addressId = "507f1f77bcf86cd799439015";
const productId = "507f1f77bcf86cd799439016";
const variantId = "507f1f77bcf86cd799439017";

const createResponse = () => {
    const res = {};
    res.status = vi.fn().mockReturnValue(res);
    res.json = vi.fn().mockReturnValue(res);
    return res;
};

const createQuery = (result) => {
    const query = Promise.resolve(result);
    query.session = vi.fn().mockReturnValue(query);
    query.lean = vi.fn().mockReturnValue(query);
    return query;
};

const createSession = () => ({
    withTransaction: vi.fn(async callback => callback()),
    endSession: vi.fn().mockResolvedValue(true)
});

const createOrderRequest = (overrides = {}) => ({
    user: {
        _id: userId,
        role: "user",
        addresses: {
            id: vi.fn().mockReturnValue({
                _id: addressId,
                fullName: "Alex Morgan"
            })
        }
    },
    params: {},
    query: {},
    body: {
        checkoutType: "BuyNow",
        productId,
        variantId,
        quantity: 1,
        addressId,
        idempotencyKey: "checkout-session-123",
        paymentMethod: "COD"
    },
    ...overrides
});

describe("Order Controller - Transaction Functions", () => {
    let req;
    let res;
    let next;
    let session;
    let startSessionSpy;

    beforeEach(() => {
        vi.clearAllMocks();

        req = createOrderRequest();
        res = createResponse();
        next = vi.fn();

        session = createSession();
        startSessionSpy = vi.spyOn(mongoose, "startSession")
            .mockResolvedValue(session);

        mocks.orderSave.mockResolvedValue(true);

        mocks.orderFindOne.mockReturnValue(createQuery(null));
        mocks.orderFindById.mockReturnValue(createQuery(null));

        mocks.productFindOne.mockResolvedValue(null);
        mocks.productFindById.mockResolvedValue(null);
        mocks.productUpdateOne.mockResolvedValue({
            modifiedCount: 1
        });

        mocks.cartFindOne.mockResolvedValue(null);
        mocks.cartUpdateOne.mockResolvedValue({ modifiedCount: 1 });

        mocks.offerFind.mockReturnValue({
            lean: vi.fn().mockResolvedValue([])
        });

        mocks.couponFindOne.mockReturnValue(createQuery(null));
        mocks.couponFindOneAndUpdate.mockResolvedValue({});
        mocks.couponUpdateOne.mockResolvedValue({
            modifiedCount: 1
        });

        mocks.couponUsageFindOne.mockReturnValue(createQuery(null));
        mocks.couponUsageCreate.mockResolvedValue(true);
        mocks.couponUsageFindOneAndDelete.mockReturnValue(createQuery(null));

        mocks.stockAdjustmentFindOne.mockReturnValue(createQuery(null));
        mocks.stockAdjustmentCreate.mockResolvedValue(true);

        mocks.debitWallet.mockResolvedValue(true);
        mocks.creditWallet.mockResolvedValue(true);
        mocks.decreaseStock.mockResolvedValue(true);

        mocks.calculateOfferPrice.mockReturnValue({
            discountPercentage: 0,
            discountAmount: 0,
            finalPrice: 500,
            appliedOffer: null
        });
    });

    describe("createOrder", () => {
        it("should reject requests from non-user roles", async () => {
            req.user.role = "admin";

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "User access only"
            });
        });

        it("should reject a missing idempotency key", async () => {
            delete req.body.idempotencyKey;

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Idempotency key is required"
            });
        });

        it("should return the existing order for a repeated idempotency key", async () => {
            const existingOrder = {
                _id: orderId
            };

            mocks.orderFindOne.mockReturnValue(
                createQuery(existingOrder)
            );

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                message: "Order already exists",
                order: existingOrder
            });

            expect(startSessionSpy).not.toHaveBeenCalled();
        });

        it("should reject an invalid checkout type", async () => {
            req.body.checkoutType = "Invalid";

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid checkout type"
            });
        });

        it("should reject an invalid payment method", async () => {
            req.body.paymentMethod = "Invalid";

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid payment method"
            });
        });

        it("should reject an invalid address ID", async () => {
            req.body.addressId = "invalid";

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid address ID"
            });
        });

        it("should return 404 when the selected address does not exist", async () => {
            req.user.addresses.id.mockReturnValue(null);

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Address not found"
            });
        });

        it("should reject an invalid BuyNow quantity", async () => {
            req.body.quantity = 0;

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid product, variant or quantity"
            });
        });

        it("should return 404 when the product is unavailable", async () => {
            mocks.productFindOne.mockResolvedValue(null);

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Product not available"
            });
        });

        it("should return 404 when the selected variant is unavailable", async () => {
            mocks.productFindOne.mockResolvedValue({
                variants: {
                    id: vi.fn().mockReturnValue(null)
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Selected variant not available"
            });
        });

        it("should reject an order when stock is insufficient", async () => {
            mocks.productFindOne.mockResolvedValue({
                variants: {
                    id: vi.fn().mockReturnValue({
                        isActive: true,
                        stock: 0
                    })
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Insufficient stock"
            });
        });

        it("should create a BuyNow COD order successfully", async () => {
            const variant = {
                _id: variantId,
                isActive: true,
                stock: 5,
                price: 500,
                originalPrice: 600
            };

            const product = {
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue(variant)
                }
            };

            mocks.productFindOne.mockResolvedValue(product);

            await createOrder(req, res, next);

            expect(startSessionSpy).toHaveBeenCalled();
            expect(session.withTransaction).toHaveBeenCalled();

            expect(res.status).toHaveBeenCalledWith(201);

            const response = res.json.mock.calls[0][0];

            expect(response.success).toBe(true);
            expect(response.message).toBe("Order created successfully");
            expect(response.order.totalAmount).toBe(550);
            expect(response.order.deliveryCharge).toBe(50);
            expect(response.order.paymentMethod).toBe("COD");

            expect(session.endSession).toHaveBeenCalled();
        });

        it("should return an error when wallet payment fails", async () => {
            req.body.paymentMethod = "Wallet";

            const variant = {
                _id: variantId,
                isActive: true,
                stock: 5,
                price: 500,
                originalPrice: 600
            };

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue(variant)
                }
            });

            mocks.debitWallet.mockRejectedValue(
                new Error("Insufficient wallet balance or user not found")
            );

            await createOrder(req, res, next);

            expect(mocks.debitWallet).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Insufficient wallet balance or user not found"
            );

            expect(session.endSession).toHaveBeenCalled();
        });

        it("should reject an empty cart", async () => {
            req.body.checkoutType = "Cart";

            mocks.cartFindOne.mockResolvedValue({
                items: []
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Your cart is empty"
            );

            expect(startSessionSpy).not.toHaveBeenCalled();
        });

        it("should reject a cart containing an unavailable product", async () => {
            req.body.checkoutType = "Cart";

            mocks.cartFindOne.mockResolvedValue({
                items: [{ productId, variantId, quantity: 1 }]
            });

            mocks.productFindById.mockResolvedValue(null);

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "One or more products are unavailable"
            );
        });

        it("should reject a cart containing an unavailable variant", async () => {
            req.body.checkoutType = "Cart";

            mocks.cartFindOne.mockResolvedValue({
                items: [{ productId, variantId, quantity: 1 }]
            });

            mocks.productFindById.mockResolvedValue({
                isPublished: true,
                isDeleted: false,
                variants: {
                    id: vi.fn().mockReturnValue(null)
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "One or more product variants are unavailable"
            );
        });

        it("should reject a cart item with insufficient stock", async () => {
            req.body.checkoutType = "Cart";

            mocks.cartFindOne.mockResolvedValue({
                items: [{ productId, variantId, quantity: 3 }]
            });

            mocks.productFindById.mockResolvedValue({
                name: "VisionHUB Glasses",
                isPublished: true,
                isDeleted: false,
                variants: {
                    id: vi.fn().mockReturnValue({
                        isActive: true,
                        stock: 2
                    })
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "VisionHUB Glasses has insufficient stock"
            );
        });

        it("should create a Cart COD order and clear the cart", async () => {
            req.body.checkoutType = "Cart";

            const variant = {
                _id: variantId,
                isActive: true,
                stock: 5,
                price: 500,
                originalPrice: 600
            };

            mocks.cartFindOne.mockResolvedValue({
                items: [{ productId, variantId, quantity: 1 }]
            });

            mocks.productFindById.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                isPublished: true,
                isDeleted: false,
                variants: {
                    id: vi.fn().mockReturnValue(variant)
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json.mock.calls[0][0].order.checkoutType).toBe("Cart");

            expect(mocks.cartUpdateOne).toHaveBeenCalledWith(
                { userId },
                { $set: { items: [] } },
                { session }
            );

            expect(mocks.decreaseStock).not.toHaveBeenCalled();
        });

        it("should create a Cart Wallet order, decrease stock and clear the cart", async () => {
            req.body.checkoutType = "Cart";
            req.body.paymentMethod = "Wallet";

            const variant = {
                _id: variantId,
                isActive: true,
                stock: 5,
                price: 500,
                originalPrice: 600
            };

            mocks.cartFindOne.mockResolvedValue({
                items: [{ productId, variantId, quantity: 1 }]
            });

            mocks.productFindById.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                isPublished: true,
                isDeleted: false,
                variants: {
                    id: vi.fn().mockReturnValue(variant)
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);

            expect(mocks.debitWallet).toHaveBeenCalled();
            expect(mocks.decreaseStock).toHaveBeenCalledWith(
                expect.objectContaining({
                    checkoutType: "Cart"
                }),
                session
            );

            expect(mocks.cartUpdateOne).toHaveBeenCalledWith(
                { userId },
                { $set: { items: [] } },
                { session }
            );
        });

        it("should not clear the cart for Razorpay payment", async () => {
            req.body.checkoutType = "Cart";
            req.body.paymentMethod = "Razorpay";

            mocks.cartFindOne.mockResolvedValue({
                items: [{ productId, variantId, quantity: 1 }]
            });

            mocks.productFindById.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                isPublished: true,
                isDeleted: false,
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(mocks.cartUpdateOne).not.toHaveBeenCalled();
            expect(mocks.decreaseStock).not.toHaveBeenCalled();
        });

        it("should reject an invalid coupon code", async () => {
            req.body.couponCode = "INVALID";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery(null));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid coupon code"
            );
            expect(startSessionSpy).not.toHaveBeenCalled();
        });

        it("should reject an expired coupon", async () => {
            req.body.couponCode = "EXPIRED";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                code: "EXPIRED",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() - 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 0
            }));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Coupon is not currently valid"
            );
        });

        it("should reject a coupon when its usage limit is reached", async () => {
            req.body.couponCode = "LIMITED";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                code: "LIMITED",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 5,
                usedCount: 3,
                reservedCount: 2,
                minPurchase: 0
            }));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Coupon usage limit reached"
            );
        });

        it("should reject a coupon when the minimum purchase is not reached", async () => {
            req.body.couponCode = "MINIMUM";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                code: "MINIMUM",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 1000
            }));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Minimum purchase amount is ₹1000"
            );
        });

        it("should calculate percentage coupon discount with maximum discount", async () => {
            req.body.couponCode = "SAVE20";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "SAVE20",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 0,
                discountType: "Percentage",
                discountValue: 20,
                maxDiscount: 50
            }));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);

            const order = res.json.mock.calls[0][0].order;

            expect(order.discount).toBe(50);
            expect(order.couponCode).toBe("SAVE20");
            expect(order.totalAmount).toBe(500);

            expect(mocks.couponUsageCreate).toHaveBeenCalled();
        });

        it("should calculate a fixed coupon discount", async () => {
            req.body.couponCode = "FLAT100";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "FLAT100",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 0,
                discountType: "Fixed",
                discountValue: 100,
                maxDiscount: null
            }));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);

            const order = res.json.mock.calls[0][0].order;

            expect(order.discount).toBe(100);
            expect(order.totalAmount).toBe(450);
            expect(order.couponCode).toBe("FLAT100");
        });

        it("should reject a coupon already used by the user", async () => {
            req.body.couponCode = "USED";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "USED",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 1,
                reservedCount: 0,
                minPurchase: 0,
                discountType: "Fixed",
                discountValue: 100,
                maxDiscount: null
            }));

            mocks.couponUsageFindOne.mockReturnValue(
                createQuery({ status: "Used" })
            );

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "You have already used this coupon"
            );

            expect(mocks.couponFindOneAndUpdate).not.toHaveBeenCalled();
        });

        it("should reject a coupon when its usage limit is reached during reservation", async () => {
            req.body.couponCode = "RACE";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "RACE",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 0,
                discountType: "Fixed",
                discountValue: 100,
                maxDiscount: null
            }));

            mocks.couponUsageFindOne.mockReturnValue(createQuery(null));
            mocks.couponFindOneAndUpdate.mockResolvedValue(null);

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Coupon usage limit reached or coupon is no longer valid"
            );
        });

        it("should reject a coupon already reserved by the user", async () => {
            req.body.couponCode = "RESERVED";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "RESERVED",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 1,
                minPurchase: 0,
                discountType: "Fixed",
                discountValue: 100,
                maxDiscount: null
            }));

            mocks.couponUsageFindOne.mockReturnValue(
                createQuery({ status: "Reserved" })
            );

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "You already have an order with this coupon pending payment"
            );

            expect(mocks.couponFindOneAndUpdate).not.toHaveBeenCalled();
        });

        it("should reserve coupon usage for Razorpay payment", async () => {
            req.body.paymentMethod = "Razorpay";
            req.body.couponCode = "SAVE100";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "SAVE100",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 0,
                discountType: "Fixed",
                discountValue: 100,
                maxDiscount: null
            }));

            mocks.couponUsageFindOne.mockReturnValue(createQuery(null));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);

            expect(mocks.couponFindOneAndUpdate).toHaveBeenCalledWith(
                expect.objectContaining({
                    _id: orderId,
                    isActive: true
                }),
                {
                    $inc: {
                        reservedCount: 1
                    }
                },
                expect.objectContaining({
                    new: true,
                    session
                })
            );

            expect(mocks.couponUsageCreate).toHaveBeenCalledWith(
                [
                    expect.objectContaining({
                        couponId: orderId,
                        userId,
                        status: "Reserved"
                    })
                ],
                { session }
            );
        });

        it("should mark coupon usage as Used for COD payment", async () => {
            req.body.couponCode = "COD100";

            mocks.productFindOne.mockResolvedValue({
                _id: productId,
                name: "VisionHUB Glasses",
                images: ["glasses.webp"],
                categoryId: "507f1f77bcf86cd799439018",
                variants: {
                    id: vi.fn().mockReturnValue({
                        _id: variantId,
                        isActive: true,
                        stock: 5,
                        price: 500,
                        originalPrice: 600
                    })
                }
            });

            mocks.couponFindOne.mockReturnValue(createQuery({
                _id: orderId,
                code: "COD100",
                isActive: true,
                startDate: new Date(Date.now() - 86400000),
                expiryDate: new Date(Date.now() + 86400000),
                usageLimit: 10,
                usedCount: 0,
                reservedCount: 0,
                minPurchase: 0,
                discountType: "Fixed",
                discountValue: 100,
                maxDiscount: null
            }));

            mocks.couponUsageFindOne.mockReturnValue(createQuery(null));

            await createOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(201);

            expect(mocks.couponFindOneAndUpdate).toHaveBeenCalledWith(
                expect.any(Object),
                {
                    $inc: {
                        usedCount: 1
                    }
                },
                expect.objectContaining({
                    new: true,
                    session
                })
            );

            expect(mocks.couponUsageCreate).toHaveBeenCalledWith(
                [
                    expect.objectContaining({
                        couponId: orderId,
                        userId,
                        status: "Used"
                    })
                ],
                { session }
            );
        });
    });

    describe("updateOrderStatus", () => {
        it("should reject an invalid order ID", async () => {
            req.params.id = "invalid";
            req.body.orderStatus = "Confirmed";

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order ID"
            );
        });

        it("should reject an invalid target status", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Random";

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order status"
            );
        });

        it("should return 404 when the order does not exist", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Confirmed";

            mocks.orderFindById.mockReturnValue(
                createQuery(null)
            );

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Order not found"
            );

            expect(session.endSession).toHaveBeenCalled();
        });

        it("should reject an invalid order status transition", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Delivered";

            const order = {
                orderStatus: "Pending",
                paymentMethod: "COD",
                paymentStatus: "Pending"
            };

            mocks.orderFindById.mockReturnValue(
                createQuery(order)
            );

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order status transition"
            );
        });

        it("should require Razorpay payment before fulfillment", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Confirmed";

            const order = {
                orderStatus: "Pending",
                paymentMethod: "Razorpay",
                paymentStatus: "Pending"
            };

            mocks.orderFindById.mockReturnValue(
                createQuery(order)
            );

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Payment must be completed before fulfillment"
            );
        });

        it("should confirm a COD order and decrease stock", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Confirmed";

            const order = {
                orderStatus: "Pending",
                paymentMethod: "COD",
                paymentStatus: "Pending",
                items: [
                    {
                        itemStatus: "Pending"
                    }
                ],
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindById.mockReturnValue(
                createQuery(order)
            );

            await updateOrderStatus(req, res, next);

            expect(mocks.decreaseStock).toHaveBeenCalledWith(
                order,
                session
            );

            expect(order.orderStatus).toBe("Confirmed");
            expect(order.items[0].itemStatus).toBe("Confirmed");
            expect(order.save).toHaveBeenCalledWith({ session });

            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should require Wallet payment before fulfillment", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Confirmed";

            mocks.orderFindById.mockReturnValue(createQuery({
                orderStatus: "Pending",
                paymentMethod: "Wallet",
                paymentStatus: "Pending"
            }));

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Wallet payment must be completed first"
            );
        });

        it("should reject updates to cancelled orders", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Confirmed";

            mocks.orderFindById.mockReturnValue(createQuery({
                orderStatus: "Cancelled",
                paymentMethod: "COD",
                paymentStatus: "Pending"
            }));

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "This order cannot be updated"
            );
        });

        it("should reject updates to delivered orders", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Shipped";

            mocks.orderFindById.mockReturnValue(createQuery({
                orderStatus: "Delivered",
                paymentMethod: "COD",
                paymentStatus: "Pending"
            }));

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "This order cannot be updated"
            );
        });

        it("should not change cancelled or returned item statuses", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Shipped";

            const order = {
                orderStatus: "Confirmed",
                paymentMethod: "COD",
                paymentStatus: "Pending",
                items: [
                    { itemStatus: "Confirmed" },
                    { itemStatus: "Cancelled" },
                    { itemStatus: "Returned" }
                ],
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindById.mockReturnValue(createQuery(order));

            await updateOrderStatus(req, res, next);

            expect(order.items[0].itemStatus).toBe("Shipped");
            expect(order.items[1].itemStatus).toBe("Cancelled");
            expect(order.items[2].itemStatus).toBe("Returned");
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should return conflict when COD stock is insufficient", async () => {
            req.params.id = orderId;
            req.body.orderStatus = "Confirmed";

            const order = {
                orderStatus: "Pending",
                paymentMethod: "COD",
                paymentStatus: "Pending",
                items: [],
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindById.mockReturnValue(createQuery(order));

            mocks.decreaseStock.mockRejectedValue(
                new Error("Insufficient stock for VisionHUB Glasses")
            );

            await updateOrderStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Insufficient stock for VisionHUB Glasses"
            );
            expect(order.save).not.toHaveBeenCalled();
        });
    });

    describe("cancelOrder", () => {
        it("should reject an invalid order ID", async () => {
            req.params.id = "invalid";
            req.body = {
                itemId
            };

            await cancelOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order ID"
            );
        });

        it("should reject an invalid order item ID", async () => {
            req.params.id = orderId;
            req.body = {
                itemId: "invalid"
            };

            await cancelOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order item ID"
            );
        });

        it("should return 404 when the order does not exist", async () => {
            req.params.id = orderId;
            req.body = {
                itemId
            };

            mocks.orderFindOne
                .mockReturnValueOnce(createQuery(null))
                .mockReturnValueOnce(createQuery(null));

            await cancelOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Order not found"
            );
        });

        it("should reject cancellation of an item that is not pending or confirmed", async () => {
            req.params.id = orderId;
            req.body = {
                itemId
            };

            const item = {
                _id: {
                    equals: vi.fn().mockReturnValue(true)
                },
                itemStatus: "Delivered"
            };

            const order = {
                items: {
                    id: vi.fn().mockReturnValue(item)
                }
            };

            mocks.orderFindOne
                .mockReturnValueOnce(createQuery(order))
                .mockReturnValueOnce(createQuery(order));

            await cancelOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "This order item cannot be cancelled"
            );
        });

        it("should cancel a pending item successfully", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                cancellationReason: "Changed my mind"
            };

            const mockItemId = {
                equals: value => value === itemId || value === mockItemId
            };

            const item = {
                _id: mockItemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Pending",
                cancellation: {},
                returnRequest: {}
            };

            const order = {
                _id: orderId,
                userId,
                items: [item],
                subtotal: 500,
                discount: 0,
                deliveryCharge: 50,
                paymentMethod: "COD",
                paymentStatus: "Pending",
                orderStatus: "Pending",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            order.items.id = vi.fn().mockReturnValue(item);

            mocks.orderFindOne.mockReturnValue(
                createQuery(order)
            );

            await cancelOrder(req, res, next);

            expect(item.itemStatus).toBe("Cancelled");
            expect(item.cancellation.reason).toBe("Changed my mind");
            expect(order.orderStatus).toBe("Cancelled");
            expect(order.cancellationReason).toBe("Changed my mind");

            expect(order.save).toHaveBeenCalledWith({ session });
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json.mock.calls[0][0].refundAmount).toBe(550);
        });

        it("should reject a non-string cancellation reason", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                cancellationReason: 123
            };

            await cancelOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid cancellation reason"
            );

            expect(startSessionSpy).not.toHaveBeenCalled();
        });

        it("should reject cancellation when the order item does not exist", async () => {
            req.params.id = orderId;
            req.body = { itemId };

            const order = {
                items: {
                    id: vi.fn().mockReturnValue(null)
                }
            };

            mocks.orderFindOne
                .mockReturnValueOnce(createQuery(order))
                .mockReturnValueOnce(createQuery(order));

            await cancelOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "This order item cannot be cancelled"
            );
        });

        it("should restore stock when a stock deduction exists", async () => {
            req.params.id = orderId;
            req.body = { itemId };

            const mockItemId = {
                equals: value => value === itemId || value === mockItemId
            };

            const item = {
                _id: mockItemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 2,
                total: 500,
                itemStatus: "Pending",
                cancellation: {}
            };

            const order = {
                _id: orderId,
                userId,
                items: [item],
                subtotal: 500,
                discount: 0,
                deliveryCharge: 50,
                paymentMethod: "COD",
                paymentStatus: "Pending",
                orderStatus: "Pending",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            order.items.id = vi.fn().mockReturnValue(item);

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            mocks.stockAdjustmentFindOne
                .mockReturnValueOnce(createQuery({ action: "DECREASE" }))
                .mockReturnValueOnce(createQuery(null));

            mocks.productUpdateOne.mockResolvedValue({
                modifiedCount: 1
            });

            await cancelOrder(req, res, next);

            expect(mocks.productUpdateOne).toHaveBeenCalledWith(
                expect.objectContaining({
                    _id: productId
                }),
                {
                    $inc: {
                        "variants.$.stock": 2
                    }
                },
                { session }
            );

            expect(mocks.stockAdjustmentCreate).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should not restore stock again when restoration already exists", async () => {
            req.params.id = orderId;
            req.body = { itemId };

            const mockItemId = {
                equals: value => value === itemId || value === mockItemId
            };

            const item = {
                _id: mockItemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Pending",
                cancellation: {}
            };

            const order = {
                _id: orderId,
                userId,
                items: [item],
                subtotal: 500,
                discount: 0,
                deliveryCharge: 50,
                paymentMethod: "COD",
                paymentStatus: "Pending",
                orderStatus: "Pending",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            order.items.id = vi.fn().mockReturnValue(item);

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            mocks.stockAdjustmentFindOne
                .mockReturnValueOnce(createQuery({ action: "DECREASE" }))
                .mockReturnValueOnce(createQuery({ action: "CANCEL_RESTORE" }));

            await cancelOrder(req, res, next);

            expect(mocks.productUpdateOne).not.toHaveBeenCalled();
            expect(mocks.stockAdjustmentCreate).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should refund the wallet when cancelling a paid Razorpay order", async () => {
            req.params.id = orderId;
            req.body = { itemId };

            const mockItemId = {
                equals: value => value === itemId || value === mockItemId
            };

            const item = {
                _id: mockItemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Pending",
                cancellation: {}
            };

            const order = {
                _id: orderId,
                userId,
                items: [item],
                subtotal: 500,
                discount: 0,
                deliveryCharge: 50,
                paymentMethod: "Razorpay",
                paymentStatus: "Paid",
                orderStatus: "Pending",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            order.items.id = vi.fn().mockReturnValue(item);

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            mocks.creditWallet.mockResolvedValue(true);

            await cancelOrder(req, res, next);

            expect(mocks.creditWallet).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId,
                    amount: 550,
                    orderId,
                    session
                })
            );

            expect(item.cancellation.refundAmount).toBe(550);
            expect(order.paymentStatus).toBe("Refunded");
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe("updateReturnStatus", () => {
        it("should reject an invalid order ID", async () => {
            req.params.id = "invalid";
            req.body = {
                itemId,
                status: "Approved"
            };

            await updateReturnStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order ID"
            );
        });

        it("should reject an invalid return status", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Pending"
            };

            await updateReturnStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid return status"
            );
        });

        it("should return 404 when the return request does not exist", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Approved"
            };

            mocks.orderFindOne.mockReturnValue(
                createQuery(null)
            );

            await updateReturnStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Return request not found or already reviewed"
            );
        });

        it("should reject a return request successfully", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Rejected",
                adminReason: "Item does not meet return conditions"
            };

            const item = {
                _id: itemId,
                itemStatus: "Delivered",
                returnRequest: {
                    status: "Requested"
                }
            };

            const order = {
                items: {
                    id: vi.fn().mockReturnValue(item)
                },
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(
                createQuery(order)
            );

            await updateReturnStatus(req, res, next);

            expect(item.returnRequest.status).toBe("Rejected");
            expect(item.returnRequest.adminReason).toBe(
                "Item does not meet return conditions"
            );

            expect(order.save).toHaveBeenCalledWith({ session });
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Return request rejected successfully"
            );
        });

        it("should approve a return and credit the wallet", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Approved",
                adminReason: "Return approved"
            };

            const item = {
                _id: itemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Delivered",
                returnRequest: {
                    status: "Requested"
                }
            };

            const order = {
                _id: orderId,
                userId,
                subtotal: 500,
                discount: 0,
                items: {
                    id: vi.fn().mockReturnValue(item),
                    every: vi.fn().mockReturnValue(true)
                },
                orderStatus: "Delivered",
                paymentStatus: "Paid",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(
                createQuery(order)
            );

            await updateReturnStatus(req, res, next);

            expect(item.itemStatus).toBe("Returned");
            expect(item.returnRequest.status).toBe("Approved");
            expect(item.returnRequest.refundAmount).toBe(500);

            expect(mocks.creditWallet).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId,
                    amount: 500,
                    orderId,
                    orderItemId: itemId,
                    session
                })
            );

            expect(order.orderStatus).toBe("Returned");
            expect(order.paymentStatus).toBe("Refunded");

            expect(order.save).toHaveBeenCalledWith({ session });
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should restore stock when approving a return", async () => {
            req.params.id = orderId;
            req.body = { itemId, status: "Approved" };

            const item = {
                _id: itemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 2,
                total: 500,
                itemStatus: "Delivered",
                returnRequest: { status: "Requested" }
            };

            const order = {
                _id: orderId,
                userId,
                subtotal: 500,
                discount: 0,
                items: {
                    id: vi.fn().mockReturnValue(item),
                    every: vi.fn().mockReturnValue(true)
                },
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            mocks.stockAdjustmentFindOne
                .mockReturnValueOnce(createQuery({ action: "DECREASE" }))
                .mockReturnValueOnce(createQuery(null));

            mocks.productUpdateOne.mockResolvedValue({ modifiedCount: 1 });

            await updateReturnStatus(req, res, next);

            expect(mocks.productUpdateOne).toHaveBeenCalledWith(
                expect.any(Object),
                {
                    $inc: { "variants.$.stock": 2 }
                },
                { session }
            );

            expect(mocks.stockAdjustmentCreate).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should calculate the proportional refund after coupon discount", async () => {
            req.params.id = orderId;
            req.body = { itemId, status: "Approved" };

            const item = {
                _id: itemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Delivered",
                returnRequest: { status: "Requested" }
            };

            const order = {
                _id: orderId,
                userId,
                subtotal: 1000,
                discount: 200,
                items: {
                    id: vi.fn().mockReturnValue(item),
                    every: vi.fn().mockReturnValue(false)
                },
                orderStatus: "Delivered",
                paymentStatus: "Paid",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            await updateReturnStatus(req, res, next);

            expect(item.returnRequest.refundAmount).toBe(400);

            expect(mocks.creditWallet).toHaveBeenCalledWith(
                expect.objectContaining({
                    amount: 400
                })
            );
        });

        it("should save null when rejection reason is empty", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Rejected",
                adminReason: "   "
            };

            const item = {
                _id: itemId,
                itemStatus: "Delivered",
                returnRequest: { status: "Requested" }
            };

            const order = {
                items: {
                    id: vi.fn().mockReturnValue(item)
                },
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            await updateReturnStatus(req, res, next);

            expect(item.returnRequest.adminReason).toBeNull();
            expect(item.returnRequest.status).toBe("Rejected");
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should reject an invalid order item ID", async () => {
            req.params.id = orderId;
            req.body = {
                itemId: "invalid",
                status: "Approved"
            };

            await updateReturnStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Invalid order item ID"
            );
        });

        it("should return 404 when the item is not eligible for return", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Approved"
            };

            const item = {
                _id: itemId,
                itemStatus: "Shipped",
                returnRequest: {
                    status: "Requested"
                }
            };

            const order = {
                items: {
                    id: vi.fn().mockReturnValue(item)
                }
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            await updateReturnStatus(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json.mock.calls[0][0].message).toBe(
                "Return request not found or already reviewed"
            );
        });

        it("should not restore stock again when restoration already exists", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Approved"
            };

            const item = {
                _id: itemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Delivered",
                returnRequest: {
                    status: "Requested"
                }
            };

            const order = {
                _id: orderId,
                userId,
                subtotal: 500,
                discount: 0,
                items: {
                    id: vi.fn().mockReturnValue(item),
                    every: vi.fn().mockReturnValue(true)
                },
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            mocks.stockAdjustmentFindOne
                .mockReturnValueOnce(createQuery({ action: "DECREASE" }))
                .mockReturnValueOnce(createQuery({ action: "RETURN_RESTORE" }));

            await updateReturnStatus(req, res, next);

            expect(mocks.productUpdateOne).not.toHaveBeenCalled();
            expect(mocks.stockAdjustmentCreate).not.toHaveBeenCalled();
            expect(item.itemStatus).toBe("Returned");
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should keep the order status unchanged when another item is active", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Approved"
            };

            const item = {
                _id: itemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Delivered",
                returnRequest: {
                    status: "Requested"
                }
            };

            const order = {
                _id: orderId,
                userId,
                subtotal: 1000,
                discount: 0,
                items: {
                    id: vi.fn().mockReturnValue(item),
                    every: vi.fn().mockReturnValue(false)
                },
                orderStatus: "Delivered",
                paymentStatus: "Paid",
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            await updateReturnStatus(req, res, next);

            expect(item.itemStatus).toBe("Returned");
            expect(order.orderStatus).toBe("Delivered");
            expect(order.paymentStatus).toBe("Paid");
            expect(order.statusHistory).toHaveLength(0);
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it("should pass an error when stock restoration fails", async () => {
            req.params.id = orderId;
            req.body = {
                itemId,
                status: "Approved"
            };

            const item = {
                _id: itemId,
                productId,
                variantId,
                productName: "VisionHUB Glasses",
                quantity: 1,
                total: 500,
                itemStatus: "Delivered",
                returnRequest: {
                    status: "Requested"
                }
            };

            const order = {
                _id: orderId,
                userId,
                subtotal: 500,
                discount: 0,
                items: {
                    id: vi.fn().mockReturnValue(item),
                    every: vi.fn().mockReturnValue(true)
                },
                statusHistory: [],
                save: vi.fn().mockResolvedValue(true)
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            mocks.stockAdjustmentFindOne
                .mockReturnValueOnce(createQuery({ action: "DECREASE" }))
                .mockReturnValueOnce(createQuery(null));

            mocks.productUpdateOne.mockResolvedValue({
                modifiedCount: 0
            });

            await updateReturnStatus(req, res, next);

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: "Stock restoration failed for VisionHUB Glasses"
                })
            );
        });
    });
});
