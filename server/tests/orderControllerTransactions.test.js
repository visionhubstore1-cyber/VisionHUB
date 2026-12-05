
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

            const item = {
                _id: {
                    equals: value => value === itemId
                },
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
    });
});
