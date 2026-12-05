
import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";

const mocks = vi.hoisted(() => ({
    orderFind: vi.fn(),
    orderCountDocuments: vi.fn(),
    orderFindOne: vi.fn(),
    orderFindById: vi.fn(),
    orderFindOneAndUpdate: vi.fn(),
    userFind: vi.fn()
}));

vi.mock("../src/models/order.js", () => ({
    default: {
        find: mocks.orderFind,
        countDocuments: mocks.orderCountDocuments,
        findOne: mocks.orderFindOne,
        findById: mocks.orderFindById,
        findOneAndUpdate: mocks.orderFindOneAndUpdate
    }
}));

vi.mock("../src/models/user.js", () => ({
    default: {
        find: mocks.userFind
    }
}));

vi.mock("../src/models/cart.js", () => ({
    default: {}
}));

vi.mock("../src/models/products.js", () => ({
    default: {}
}));

vi.mock("../src/models/coupon.js", () => ({
    default: {}
}));

vi.mock("../src/models/offer.js", () => ({
    default: {}
}));

vi.mock("../src/models/couponUsage.js", () => ({
    default: {}
}));

vi.mock("../src/models/StockAdjustment.js", () => ({
    default: {}
}));

vi.mock("../src/utils/calculateOfferPrice.js", () => ({
    default: vi.fn()
}));

vi.mock("../src/services/walletService.js", () => ({
    debitWallet: vi.fn(),
    creditWallet: vi.fn()
}));

vi.mock("../src/controllers/productController.js", () => ({
    decreaseStock: vi.fn()
}));

import {
    getMyOrders,
    getOrderDetails,
    getAllOrders,
    getAdminOrderDetails,
    requestOrderReturn,
    getAllReturnRequests
} from "../src/controllers/orderController.js";

const validOrderId = "507f1f77bcf86cd799439011";
const validItemId = "507f1f77bcf86cd799439012";
const validUserId = "507f1f77bcf86cd799439013";

const createResponse = () => {
    const res = {};

    res.status = vi.fn().mockReturnValue(res);
    res.json = vi.fn().mockReturnValue(res);

    return res;
};

const createRequest = (overrides = {}) => ({
    user: {
        _id: validUserId,
        role: "user"
    },
    params: {},
    query: {},
    body: {},
    ...overrides
});

const createQuery = (result) => {
    const query = Promise.resolve(result);

    query.sort = vi.fn().mockReturnValue(query);
    query.skip = vi.fn().mockReturnValue(query);
    query.limit = vi.fn().mockReturnValue(query);
    query.populate = vi.fn().mockReturnValue(query);
    query.select = vi.fn().mockReturnValue(query);

    return query;
};

describe("Order Controller", () => {
    let req;
    let res;
    let next;

    beforeEach(() => {
        vi.clearAllMocks();

        req = createRequest();
        res = createResponse();
        next = vi.fn();

        mocks.orderFind.mockReturnValue(createQuery([]));
        mocks.orderCountDocuments.mockResolvedValue(0);
        mocks.orderFindOne.mockReturnValue(createQuery(null));
        mocks.orderFindById.mockReturnValue(createQuery(null));
        mocks.orderFindOneAndUpdate.mockReturnValue(createQuery(null));
        mocks.userFind.mockReturnValue(createQuery([]));
    });

    describe("getMyOrders", () => {
        it("should return 400 for an invalid order status", async () => {
            req.query = {
                status: "Invalid"
            };

            await getMyOrders(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid order status"
            });
        });

        it("should return 400 for an invalid sort option", async () => {
            req.query = {
                sort: "random"
            };

            await getMyOrders(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid sort option"
            });
        });

        it("should return empty orders for an invalid search ID", async () => {
            req.query = {
                search: "invalid-id"
            };

            await getMyOrders(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                orders: [],
                pagination: {
                    currentPage: 1,
                    totalPages: 0,
                    totalOrders: 0,
                    limit: 2
                }
            });

            expect(mocks.orderFind).not.toHaveBeenCalled();
        });

        it("should return the user's orders successfully", async () => {
            const orders = [
                {
                    toObject: () => ({
                        _id: validOrderId,
                        orderStatus: "Pending"
                    })
                }
            ];

            mocks.orderFind.mockReturnValue(createQuery(orders));
            mocks.orderCountDocuments.mockResolvedValue(1);

            await getMyOrders(req, res, next);

            expect(mocks.orderFind).toHaveBeenCalledWith({
                userId: validUserId
            });

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                orders: [
                    {
                        _id: validOrderId,
                        orderStatus: "Pending"
                    }
                ],
                pagination: {
                    currentPage: 1,
                    totalPages: 1,
                    totalOrders: 1,
                    limit: 2
                }
            });
        });

        it("should filter returned items inside the orders", async () => {
            const orders = [
                {
                    toObject: () => ({
                        _id: validOrderId,
                        items: [
                            {
                                itemStatus: "Returned"
                            },
                            {
                                itemStatus: "Delivered"
                            }
                        ]
                    })
                }
            ];

            req.query = {
                status: "Returned"
            };

            mocks.orderFind.mockReturnValue(createQuery(orders));

            await getMyOrders(req, res, next);

            const response = res.json.mock.calls[0][0];

            expect(response.orders[0].items).toEqual([
                {
                    itemStatus: "Returned"
                }
            ]);
        });

        it("should call next when a database error occurs", async () => {
            const error = new Error("Database error");

            mocks.orderFind.mockImplementation(() => {
                throw error;
            });

            await getMyOrders(req, res, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe("getOrderDetails", () => {
        it("should return 400 for an invalid order ID", async () => {
            req.params = {
                id: "invalid-id"
            };

            await getOrderDetails(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid order ID"
            });
        });

        it("should return 404 when the order does not exist", async () => {
            req.params = {
                id: validOrderId
            };

            mocks.orderFindOne.mockReturnValue(createQuery(null));

            await getOrderDetails(req, res, next);

            expect(mocks.orderFindOne).toHaveBeenCalledWith({
                _id: validOrderId,
                userId: validUserId
            });

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Order not found"
            });
        });

        it("should return the order details successfully", async () => {
            const order = {
                _id: validOrderId,
                orderStatus: "Delivered"
            };

            req.params = {
                id: validOrderId
            };

            mocks.orderFindOne.mockReturnValue(createQuery(order));

            await getOrderDetails(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                order
            });
        });
    });

    describe("getAllOrders", () => {
        it("should return 400 for an invalid order status", async () => {
            req.query = {
                status: "Invalid"
            };

            await getAllOrders(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid order status"
            });
        });

        it("should return 400 for an invalid sort option", async () => {
            req.query = {
                sort: "random"
            };

            await getAllOrders(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid sort option"
            });
        });

        it("should return empty orders when no matching user is found", async () => {
            req.query = {
                search: "unknown customer"
            };

            mocks.userFind.mockReturnValue(createQuery([]));

            await getAllOrders(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);

            expect(res.json).toHaveBeenCalledWith({
                success: true,
                orders: [],
                summary: {
                    totalOrders: 0,
                    pendingOrders: 0,
                    deliveredOrders: 0,
                    cancelledOrders: 0
                },
                pagination: {
                    currentPage: 1,
                    totalPages: 0,
                    totalOrders: 0,
                    limit: 10
                }
            });
        });

        it("should return all orders with summary successfully", async () => {
            const orders = [
                {
                    toObject: () => ({
                        _id: validOrderId,
                        orderStatus: "Pending"
                    })
                }
            ];

            mocks.orderFind.mockReturnValue(createQuery(orders));
            mocks.orderCountDocuments
                .mockResolvedValueOnce(1)
                .mockResolvedValueOnce(2)
                .mockResolvedValueOnce(3)
                .mockResolvedValueOnce(1)
                .mockResolvedValueOnce(10);

            await getAllOrders(req, res, next);

            expect(mocks.orderFind).toHaveBeenCalled();

            expect(res.status).toHaveBeenCalledWith(200);

            const response = res.json.mock.calls[0][0];

            expect(response.success).toBe(true);
            expect(response.orders).toHaveLength(1);
            expect(response.summary).toEqual({
                totalOrders: 10,
                pendingOrders: 2,
                deliveredOrders: 3,
                cancelledOrders: 1
            });
        });

        it("should add matching cancelled items to the admin response", async () => {
            const order = {
                items: [
                    {
                        itemStatus: "Cancelled"
                    },
                    {
                        itemStatus: "Delivered"
                    }
                ],
                toObject() {
                    return {
                        _id: validOrderId,
                        items: this.items
                    };
                }
            };

            req.query = {
                status: "Cancelled"
            };

            mocks.orderFind.mockReturnValue(createQuery([order]));

            await getAllOrders(req, res, next);

            const response = res.json.mock.calls[0][0];

            expect(response.orders[0].matchingItems).toEqual([
                {
                    itemStatus: "Cancelled"
                }
            ]);
        });
    });

    describe("getAdminOrderDetails", () => {
        it("should return 400 for an invalid order ID", async () => {
            req.params = {
                id: "invalid-id"
            };

            await getAdminOrderDetails(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid order ID"
            });
        });

        it("should return 404 when the order does not exist", async () => {
            req.params = {
                id: validOrderId
            };

            mocks.orderFindById.mockReturnValue(createQuery(null));

            await getAdminOrderDetails(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Order not found"
            });
        });

        it("should return admin order details successfully", async () => {
            const order = {
                _id: validOrderId,
                orderStatus: "Pending"
            };

            req.params = {
                id: validOrderId
            };

            mocks.orderFindById.mockReturnValue(createQuery(order));

            await getAdminOrderDetails(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                order
            });
        });
    });

    describe("requestOrderReturn", () => {
        beforeEach(() => {
            req.params = {
                id: validOrderId
            };

            req.body = {
                itemId: validItemId,
                reason: "Product is damaged"
            };
        });

        it("should return 400 for an invalid order ID", async () => {
            req.params.id = "invalid-id";

            await requestOrderReturn(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid order ID"
            });
        });

        it("should return 400 for an invalid item ID", async () => {
            req.body.itemId = "invalid-id";

            await requestOrderReturn(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid order item ID"
            });
        });

        it("should return 400 when the return reason is missing", async () => {
            req.body.reason = "   ";

            await requestOrderReturn(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Return reason is required"
            });
        });

        it("should return 400 when the item is not eligible for return", async () => {
            mocks.orderFindOneAndUpdate.mockReturnValue(createQuery(null));

            await requestOrderReturn(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Item is not eligible for return or a return request already exists"
            });
        });

        it("should submit the return request successfully", async () => {
            const order = {
                _id: validOrderId,
                orderStatus: "Delivered"
            };

            mocks.orderFindOneAndUpdate.mockReturnValue(
                createQuery(order)
            );

            await requestOrderReturn(req, res, next);

            expect(mocks.orderFindOneAndUpdate).toHaveBeenCalledWith(
                {
                    _id: validOrderId,
                    userId: validUserId,
                    items: {
                        $elemMatch: {
                            _id: validItemId,
                            itemStatus: "Delivered",
                            "returnRequest.status": "Not Requested"
                        }
                    }
                },
                {
                    $set: {
                        "items.$.returnRequest.status": "Requested",
                        "items.$.returnRequest.reason": "Product is damaged",
                        "items.$.returnRequest.requestedAt": expect.any(Date)
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                message: "Item return request submitted successfully",
                order
            });
        });
    });

    describe("getAllReturnRequests", () => {
        it("should return 400 for an invalid return status", async () => {
            req.query = {
                status: "Invalid"
            };

            await getAllReturnRequests(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: "Invalid return status"
            });
        });

        it("should return return requests successfully", async () => {
            const item = {
                _id: validItemId,
                productName: "VisionHUB Glasses",
                returnRequest: {
                    status: "Requested",
                    reason: "Product is damaged"
                }
            };

            const order = {
                _id: validOrderId,
                createdAt: new Date("2026-12-01"),
                userId: {
                    name: "Alex",
                    email: "alex@gmail.com"
                },
                paymentMethod: "Wallet",
                paymentStatus: "Paid",
                shippingAddress: {},
                items: [item]
            };

            mocks.orderFind.mockReturnValue(createQuery([order]));
            mocks.orderCountDocuments.mockResolvedValue(1);

            await getAllReturnRequests(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);

            const response = res.json.mock.calls[0][0];

            expect(response.success).toBe(true);
            expect(response.returnRequests).toHaveLength(1);
            expect(response.returnRequests[0]).toEqual({
                orderId: validOrderId,
                orderDate: order.createdAt,
                customer: order.userId,
                paymentMethod: "Wallet",
                paymentStatus: "Paid",
                shippingAddress: order.shippingAddress,
                item
            });

            expect(response.pagination.totalRequests).toBe(1);
        });

        it("should return an empty list when there are no return requests", async () => {
            mocks.orderFind.mockReturnValue(createQuery([]));
            mocks.orderCountDocuments.mockResolvedValue(0);

            await getAllReturnRequests(req, res, next);

            const response = res.json.mock.calls[0][0];

            expect(response.success).toBe(true);
            expect(response.returnRequests).toEqual([]);
            expect(response.pagination.totalRequests).toBe(0);
        });
    });
});
