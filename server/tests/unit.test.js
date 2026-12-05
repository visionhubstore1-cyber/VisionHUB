
import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { validationResult } from 'express-validator';
import { registerValidation } from '../src/middleware/authValidators.js';
import jwt from 'jsonwebtoken';
import {
    createRazorpayOrder,
    verifyRazorpayPayment
} from '../src/controllers/paymentController.js';
import { createHmac } from 'node:crypto';

const runValidation = async (data) => {
    const req = { body: data };

    for (const validation of registerValidation) {
        await validation.run(req);
    }

    return validationResult(req);
};

let authController;

beforeAll(async () => {
    authController = await vi.importActual(
        '../src/controllers/authController.js'
    );
});
const mocks = vi.hoisted(() => ({
    orderFindOne: vi.fn(),
    razorpayCreate: vi.fn(),
    razorpayOrderFetch: vi.fn(),
    razorpayPaymentFetch: vi.fn(),
    startSession: vi.fn(),
    decreaseStock: vi.fn(),
    creditWallet: vi.fn(),
    cartUpdate: vi.fn(),
    couponFindOne: vi.fn(),
    couponUsageUpdate: vi.fn(),
    couponUpdate: vi.fn(),
    productUpdateOne: vi.fn(),
    adjustmentFindOne: vi.fn(),
    adjustmentCreate: vi.fn(),
    userFindOneAndUpdate: vi.fn(),
    userFindByIdAndUpdate: vi.fn(),
    walletTransactionCreate: vi.fn(),
    couponCreate: vi.fn(),
    couponFind: vi.fn(),
    couponFindByIdAndUpdate: vi.fn(),
    couponFindByIdAndDelete: vi.fn(),
    couponUsageFindOne: vi.fn(),
    couponUsageDistinct: vi.fn(),
    userFindOne: vi.fn(),
    userCreate: vi.fn(),
    userFindById: vi.fn(),
    otpIssue: vi.fn(),
    otpVerify: vi.fn(),
    googleVerify: vi.fn(),
}));

vi.mock('../src/models/user.js', () => ({
    default: {
        findOne: mocks.userFindOne,
        findOneAndUpdate: mocks.userFindOneAndUpdate,
        findByIdAndUpdate: mocks.userFindByIdAndUpdate,
        findById: mocks.userFindById,
        create: mocks.userCreate,
    },
}));

vi.mock('../src/services/otpService.js', () => ({
    issueOtp: mocks.otpIssue,
    verifyOtp: mocks.otpVerify,
}));

vi.mock('google-auth-library', () => ({
    OAuth2Client: class {
        verifyIdToken(...args) {
            return mocks.googleVerify(...args);
        }
    },
}));

vi.mock('../src/models/walletTransaction.js', () => ({
    default: {
        create: mocks.walletTransactionCreate,
    },
}));

vi.mock('../src/models/products.js', () => ({
    default: {
        updateOne: mocks.productUpdateOne,
    },
}));

vi.mock('../src/models/StockAdjustment.js', () => ({
    default: {
        findOne: mocks.adjustmentFindOne,
        create: mocks.adjustmentCreate,
    },
}));

vi.mock('../src/utils/razorpay.js', () => ({
    default: {
        orders: {
            create: mocks.razorpayCreate,
            fetch: mocks.razorpayOrderFetch,
        },
        payments: {
            fetch: mocks.razorpayPaymentFetch,
        },
    },
}));

vi.mock('../src/models/order.js', () => ({
    default: { findOne: mocks.orderFindOne },
}));

vi.mock('../src/models/cart.js', () => ({
    default: { updateOne: mocks.cartUpdate },
}));

vi.mock('../src/models/coupon.js', () => ({
    default: {
        findOne: mocks.couponFindOne,
        find: mocks.couponFind,
        create: mocks.couponCreate,
        updateOne: mocks.couponUpdate,
        findByIdAndUpdate: mocks.couponFindByIdAndUpdate,
        findByIdAndDelete: mocks.couponFindByIdAndDelete,
    },
}));

vi.mock('../src/models/couponUsage.js', () => ({
    default: {
        findOneAndUpdate: mocks.couponUsageUpdate,
        findOne: mocks.couponUsageFindOne,
        distinct: mocks.couponUsageDistinct,
    },
}));

vi.mock('../src/controllers/productController.js', () => ({
    decreaseStock: mocks.decreaseStock,
}));

vi.mock('../src/services/walletService.js', () => ({
    creditWallet: mocks.creditWallet,
}));

vi.mock('mongoose', async (importOriginal) => {
    const actual = await importOriginal();

    return {
        ...actual,
        default: {
            ...actual.default,
            startSession: mocks.startSession,
        },
    };
});

describe('Registration Name Validation', () => {
    it('should reject an empty name', async () => {
        const result = await runValidation({
            name: '',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.array()[0].msg).toBe('Name is required');
    });

    it('should reject a name with less than 2 characters', async () => {
        const result = await runValidation({
            name: 'A',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.array().some(
            error => error.msg === 'Name must be between 2 and 80 characters'
        )).toBe(true);
    });

    it('should reject a name with more than 80 characters', async () => {
        const result = await runValidation({
            name: 'A'.repeat(81),
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.array().some(
            error => error.msg === 'Name must be between 2 and 80 characters'
        )).toBe(true);
    });

    it('should reject numbers in the name', async () => {
        const result = await runValidation({
            name: 'Alex123',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.array().some(
            error => error.msg === 'Name can contain only letters and spaces'
        )).toBe(true);
    });

    it('should accept a valid name', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(true);
    });

    it('should trim spaces around the name', async () => {
        const req = {
            body: {
                name: ' Alex Morgan ',
                email: 'alex@gmail.com',
                password: 'password123',
            },
        };

        for (const validation of registerValidation) {
            await validation.run(req);
        }

        expect(req.body.name).toBe('Alex Morgan');
        expect(validationResult(req).isEmpty()).toBe(true);
    });
});

describe('Registration Email Validation', () => {
    it('should reject an empty email', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: '',
            password: 'password123',
        });

        expect(result.array().some(
            error => error.msg === 'Email is required'
        )).toBe(true);
    });

    it('should reject an invalid email format', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex',
            password: 'password123',
        });

        expect(result.array().some(
            error => error.msg === 'Enter a valid email'
        )).toBe(true);
    });

    it('should accept a valid email', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(true);
    });

    it('should trim spaces around email', async () => {
        const req = {
            body: {
                name: 'Alex Morgan',
                email: ' alex@gmail.com ',
                password: 'password123',
            },
        };

        for (const validation of registerValidation) {
            await validation.run(req);
        }

        expect(req.body.email).toBe('alex@gmail.com');
        expect(validationResult(req).isEmpty()).toBe(true);
    });
});

describe('Registration Phone Validation', () => {
    it('should accept registration without a phone number', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(true);
    });

    it('should accept an empty phone number', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            phone: '',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(true);
    });

    it('should accept a valid 10-digit phone number', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            phone: '9876543210',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(true);
    });

    it('should reject a phone number starting with an invalid digit', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            phone: '5876543210',
            password: 'password123',
        });

        expect(result.array().some(
            error => error.msg === 'Please enter a valid phone number.'
        )).toBe(true);
    });

    it('should reject a phone number with less than 10 digits', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            phone: '987654321',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(false);
    });

    it('should reject letters in the phone number', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            phone: '98765abc10',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(false);
    });

    it('should trim spaces around a valid phone number', async () => {
        const req = {
            body: {
                name: 'Alex Morgan',
                email: 'alex@gmail.com',
                phone: ' 9876543210 ',
                password: 'password123',
            },
        };

        for (const validation of registerValidation) {
            await validation.run(req);
        }

        expect(req.body.phone).toBe('9876543210');
        expect(validationResult(req).isEmpty()).toBe(true);
    });
});

describe('Registration Password Validation', () => {
    it('should reject an empty password', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: '',
        });

        expect(result.isEmpty()).toBe(false);
    });

    it('should reject a password with less than 8 characters', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 'pass123',
        });

        expect(result.array().some(
            error => error.msg === 'Password must be at least 8 characters'
        )).toBe(true);
    });

    it('should reject a password containing spaces', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 'pass word123',
        });

        expect(result.array().some(
            error => error.msg === 'Password must not contain spaces'
        )).toBe(true);
    });

    it('should reject a password that is not a string', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 12345678,
        });

        expect(result.array().some(
            error => error.msg === 'Password must be text'
        )).toBe(true);
    });

    it('should accept a valid password', async () => {
        const result = await runValidation({
            name: 'Alex Morgan',
            email: 'alex@gmail.com',
            password: 'password123',
        });

        expect(result.isEmpty()).toBe(true);
    });
});

const createResponse = () => {
    const res = {
        status: vi.fn(),
        json: vi.fn(),
        cookie: vi.fn(),
        clearCookie: vi.fn(),
    };

    res.status.mockReturnValue(res);
    res.json.mockReturnValue(res);

    return res;
};

const createAuthUser = (overrides = {}) => ({
    _id: 'user123',
    name: 'Alex Morgan',
    email: 'alex@gmail.com',
    phone: '9876543210',
    role: 'user',
    password: 'password123',
    isEmailVerified: true,
    isBlocked: false,
    profileImage: '',
    save: vi.fn().mockResolvedValue(true),
    comparePassword: vi.fn().mockResolvedValue(true),
    ...overrides,
});

const createUserQuery = (user) => {
    const query = Promise.resolve(user);

    query.select = vi.fn().mockResolvedValue(user);

    return query;
};
const createOrder = (overrides = {}) => ({
    _id: 'order123',
    userId: 'user123',
    paymentMethod: 'Razorpay',
    paymentStatus: 'Pending',
    orderStatus: 'Pending',
    totalAmount: 1000,
    razorpayOrderId: null,
    checkoutType: 'BuyNow',
    items: [],
    couponCode: null,
    statusHistory: [],
    save: vi.fn().mockResolvedValue(true),
    ...overrides,
});

const createSession = () => ({
    withTransaction: vi.fn(async callback => callback()),
    endSession: vi.fn().mockResolvedValue(true),
});

beforeEach(() => {
    vi.clearAllMocks();

    process.env.RAZORPAY_KEY_SECRET = 'test_secret';

    mocks.startSession.mockResolvedValue(createSession());
    mocks.decreaseStock.mockResolvedValue(true);
    mocks.creditWallet.mockResolvedValue(true);
    mocks.cartUpdate.mockResolvedValue({ modifiedCount: 1 });

    mocks.adjustmentFindOne.mockReturnValue({
        session: vi.fn().mockResolvedValue(null),
    });

    mocks.productUpdateOne.mockResolvedValue({
        modifiedCount: 1,
    });

    mocks.adjustmentCreate.mockResolvedValue(true);

    mocks.userFindOneAndUpdate.mockResolvedValue({
        walletBalance: 800,
    });

    mocks.userFindByIdAndUpdate.mockResolvedValue({
        walletBalance: 1200,
    });

    mocks.walletTransactionCreate.mockResolvedValue(true);

    mocks.couponFindOne.mockResolvedValue(null);

    mocks.couponCreate.mockResolvedValue({
        _id: 'coupon123',
    });

    mocks.couponFind.mockReturnValue({
        sort: vi.fn().mockResolvedValue([]),
    });

    mocks.couponFindByIdAndUpdate.mockResolvedValue({
        _id: 'coupon123',
    });

    mocks.couponFindByIdAndDelete.mockResolvedValue({
        _id: 'coupon123',
    });

    mocks.couponUsageFindOne.mockResolvedValue(null);
    mocks.couponUsageDistinct.mockResolvedValue([]);

    process.env.JWT_SECRET = 'test_jwt_secret';
    process.env.GOOGLE_CLIENT_ID = 'test_google_client_id';

    mocks.userFindOne.mockImplementation(() => createUserQuery(null));
    mocks.userFindById.mockResolvedValue(null);
    mocks.userCreate.mockResolvedValue(createAuthUser());

    mocks.otpIssue.mockResolvedValue({
        expiresAt: new Date(Date.now() + 180000),
    });

    mocks.otpVerify.mockResolvedValue({
        userId: 'user123',
    });

    mocks.googleVerify.mockReset();    
});

describe('Payment Controller Unit Tests', () => {
    describe('createRazorpayOrder', () => {
        it('should reject when order ID is missing', async () => {
            const req = { body: {}, user: { _id: 'user123' } };
            const res = createResponse();
            const next = vi.fn();

            await createRazorpayOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                message: 'Order ID is required',
            }));
        });

        it('should reject when pending order is not found', async () => {
            mocks.orderFindOne.mockResolvedValue(null);

            const req = {
                body: { orderId: 'order123' },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await createRazorpayOrder(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should create a Razorpay order with amount in paise', async () => {
            const order = createOrder();

            mocks.orderFindOne.mockResolvedValue(order);
            mocks.razorpayCreate.mockResolvedValue({
                id: 'razorpay123',
            });

            const req = {
                body: { orderId: 'order123' },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await createRazorpayOrder(req, res, next);

            expect(mocks.razorpayCreate).toHaveBeenCalledWith({
                amount: 100000,
                currency: 'INR',
                receipt: 'order_order123',
            });

            expect(order.razorpayOrderId).toBe('razorpay123');
            expect(order.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should reuse an existing Razorpay order', async () => {
            const order = createOrder({
                razorpayOrderId: 'razorpay123',
            });

            mocks.orderFindOne.mockResolvedValue(order);
            mocks.razorpayOrderFetch.mockResolvedValue({
                id: 'razorpay123',
            });

            const req = {
                body: { orderId: 'order123' },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await createRazorpayOrder(req, res, next);

            expect(mocks.razorpayOrderFetch).toHaveBeenCalledWith(
                'razorpay123'
            );
            expect(mocks.razorpayCreate).not.toHaveBeenCalled();
            expect(order.save).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should pass Razorpay errors to next', async () => {
            const error = new Error('Razorpay error');

            mocks.orderFindOne.mockRejectedValue(error);

            const req = {
                body: { orderId: 'order123' },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await createRazorpayOrder(req, res, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('verifyRazorpayPayment', () => {
        it('should reject missing payment details', async () => {
            const req = {
                body: { orderId: 'order123' },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should reject when order is not found', async () => {
            mocks.orderFindOne.mockResolvedValue(null);

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: 'signature',
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return success when payment is already paid', async () => {
            const order = createOrder({ paymentStatus: 'Paid' });
            mocks.orderFindOne.mockResolvedValue(order);

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: 'signature',
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(mocks.razorpayPaymentFetch).not.toHaveBeenCalled();
        });

        it('should return success when payment is already refunded', async () => {
            const order = createOrder({ paymentStatus: 'Refunded' });
            mocks.orderFindOne.mockResolvedValue(order);

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: 'signature',
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(mocks.razorpayPaymentFetch).not.toHaveBeenCalled();
        });

        it('should reject when Razorpay order ID is missing', async () => {
            mocks.orderFindOne.mockResolvedValue(createOrder());

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: 'signature',
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should reject an invalid payment signature', async () => {
            mocks.orderFindOne.mockResolvedValue(
                createOrder({ razorpayOrderId: 'razorpay123' })
            );

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: 'wrong_signature',
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(mocks.razorpayPaymentFetch).not.toHaveBeenCalled();
        });

        it('should reject payment that is not captured', async () => {
            const order = createOrder({
                razorpayOrderId: 'razorpay123',
            });

            mocks.orderFindOne.mockResolvedValue(order);

            const signature = createHmac('sha256', 'test_secret')
                .update('razorpay123|payment123')
                .digest('hex');

            mocks.razorpayPaymentFetch.mockResolvedValue({
                order_id: 'razorpay123',
                amount: 100000,
                currency: 'INR',
                status: 'authorized',
            });

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: signature,
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should verify captured payment and mark order as paid', async () => {
            const order = createOrder({
                razorpayOrderId: 'razorpay123',
            });

            const currentOrder = createOrder({
                razorpayOrderId: 'razorpay123',
            });

            mocks.orderFindOne
                .mockResolvedValueOnce(order)
                .mockReturnValueOnce({
                    session: vi.fn().mockResolvedValue(currentOrder),
                });

            const signature = createHmac('sha256', 'test_secret')
                .update('razorpay123|payment123')
                .digest('hex');

            mocks.razorpayPaymentFetch.mockResolvedValue({
                order_id: 'razorpay123',
                amount: 100000,
                currency: 'INR',
                status: 'captured',
            });

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: signature,
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(mocks.decreaseStock).toHaveBeenCalled();
            expect(currentOrder.paymentStatus).toBe('Paid');
            expect(currentOrder.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
            expect(next).not.toHaveBeenCalled();
        });

        it('should clear purchased cart items after Cart checkout', async () => {
            const order = createOrder({
                razorpayOrderId: 'razorpay123',
            });

            const currentOrder = createOrder({
                razorpayOrderId: 'razorpay123',
                checkoutType: 'Cart',
                items: [
                    { productId: 'product123', variantId: 'variant123' },
                ],
            });

            mocks.orderFindOne
                .mockResolvedValueOnce(order)
                .mockReturnValueOnce({
                    session: vi.fn().mockResolvedValue(currentOrder),
                });

            const signature = createHmac('sha256', 'test_secret')
                .update('razorpay123|payment123')
                .digest('hex');

            mocks.razorpayPaymentFetch.mockResolvedValue({
                order_id: 'razorpay123',
                amount: 100000,
                currency: 'INR',
                status: 'captured',
            });

            const req = {
                body: {
                    orderId: 'order123',
                    razorpay_payment_id: 'payment123',
                    razorpay_signature: signature,
                },
                user: { _id: 'user123' },
            };
            const res = createResponse();
            const next = vi.fn();

            await verifyRazorpayPayment(req, res, next);

            expect(mocks.cartUpdate).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });
});

let actualDecreaseStock;

beforeAll(async () => {
    const actualProductController = await vi.importActual(
        '../src/controllers/productController.js'
    );

    actualDecreaseStock = actualProductController.decreaseStock;
});

const createStockOrder = (itemOverrides = {}) => ({
    _id: 'order123',
    items: [
        {
            _id: 'item123',
            productId: 'product123',
            variantId: 'variant123',
            productName: 'Sunglasses',
            quantity: 2,
            itemStatus: 'Active',
            ...itemOverrides,
        },
    ],
});

const stockSession = { id: 'test-session' };

describe('Stock Management Unit Tests', () => {
    it('should decrease stock for a valid order item', async () => {
        const order = createStockOrder();

        await actualDecreaseStock(order, stockSession);

        expect(mocks.productUpdateOne).toHaveBeenCalledWith(
            {
                _id: 'product123',
                variants: {
                    $elemMatch: {
                        _id: 'variant123',
                        stock: { $gte: 2 },
                        isActive: true,
                    },
                },
            },
            {
                $inc: {
                    'variants.$.stock': -2,
                },
            },
            { session: stockSession }
        );

        expect(mocks.adjustmentCreate).toHaveBeenCalledWith(
            [
                {
                    orderId: 'order123',
                    orderItemId: 'item123',
                    productId: 'product123',
                    variantId: 'variant123',
                    quantity: 2,
                    action: 'DECREASE',
                },
            ],
            { session: stockSession }
        );
    });

    it('should not decrease stock for a cancelled item', async () => {
        await actualDecreaseStock(
            createStockOrder({ itemStatus: 'Cancelled' }),
            stockSession
        );

        expect(mocks.adjustmentFindOne).not.toHaveBeenCalled();
        expect(mocks.productUpdateOne).not.toHaveBeenCalled();
        expect(mocks.adjustmentCreate).not.toHaveBeenCalled();
    });

    it('should not decrease stock for a returned item', async () => {
        await actualDecreaseStock(
            createStockOrder({ itemStatus: 'Returned' }),
            stockSession
        );

        expect(mocks.adjustmentFindOne).not.toHaveBeenCalled();
        expect(mocks.productUpdateOne).not.toHaveBeenCalled();
        expect(mocks.adjustmentCreate).not.toHaveBeenCalled();
    });

    it('should not decrease stock again if an adjustment already exists', async () => {
        mocks.adjustmentFindOne.mockReturnValue({
            session: vi.fn().mockResolvedValue({
                _id: 'adjustment123',
            }),
        });

        await actualDecreaseStock(createStockOrder(), stockSession);

        expect(mocks.productUpdateOne).not.toHaveBeenCalled();
        expect(mocks.adjustmentCreate).not.toHaveBeenCalled();
    });

    it('should throw an error when stock is insufficient', async () => {
        mocks.productUpdateOne.mockResolvedValue({
            modifiedCount: 0,
        });

        await expect(
            actualDecreaseStock(createStockOrder(), stockSession)
        ).rejects.toThrow('Insufficient stock for Sunglasses');

        expect(mocks.adjustmentCreate).not.toHaveBeenCalled();
    });
});

let actualDebitWallet;
let actualCreditWallet;

beforeAll(async () => {
    const walletService = await vi.importActual(
        '../src/services/walletService.js'
    );

    actualDebitWallet = walletService.debitWallet;
    actualCreditWallet = walletService.creditWallet;
});

const walletSession = {
    inTransaction: () => true,
};

describe('Wallet Service Unit Tests', () => {
    it('should debit wallet balance successfully', async () => {
        const result = await actualDebitWallet({
            userId: 'user123',
            amount: 200,
            description: 'Order payment',
            orderId: 'order123',
            session: walletSession,
        });

        expect(result).toBe(800);

        expect(mocks.userFindOneAndUpdate).toHaveBeenCalledWith(
            {
                _id: 'user123',
                walletBalance: { $gte: 200 },
            },
            {
                $inc: { walletBalance: -200 },
            },
            {
                new: true,
                session: walletSession,
            }
        );

        expect(mocks.walletTransactionCreate).toHaveBeenCalledWith(
            [
                {
                    userId: 'user123',
                    type: 'Debit',
                    amount: 200,
                    description: 'Order payment',
                    orderId: 'order123',
                },
            ],
            { session: walletSession }
        );
    });

    it('should throw an error when wallet balance is insufficient', async () => {
        mocks.userFindOneAndUpdate.mockResolvedValue(null);

        await expect(
            actualDebitWallet({
                userId: 'user123',
                amount: 200,
                session: walletSession,
            })
        ).rejects.toThrow('Insufficient wallet balance or user not found');

        expect(mocks.walletTransactionCreate).not.toHaveBeenCalled();
    });

    it('should credit wallet balance successfully', async () => {
        const result = await actualCreditWallet({
            userId: 'user123',
            amount: 200,
            description: 'Order refund',
            orderId: 'order123',
            orderItemId: 'item123',
            session: walletSession,
        });

        expect(result).toBe(1200);

        expect(mocks.userFindByIdAndUpdate).toHaveBeenCalledWith(
            'user123',
            {
                $inc: { walletBalance: 200 },
            },
            {
                new: true,
                session: walletSession,
            }
        );

        expect(mocks.walletTransactionCreate).toHaveBeenCalledWith(
            [
                {
                    userId: 'user123',
                    type: 'Credit',
                    amount: 200,
                    description: 'Order refund',
                    orderId: 'order123',
                    orderItemId: 'item123',
                },
            ],
            { session: walletSession }
        );
    });

    it('should throw an error when user is not found during credit', async () => {
        mocks.userFindByIdAndUpdate.mockResolvedValue(null);

        await expect(
            actualCreditWallet({
                userId: 'user123',
                amount: 200,
                session: walletSession,
            })
        ).rejects.toThrow('User not found');

        expect(mocks.walletTransactionCreate).not.toHaveBeenCalled();
    });

    it.each([null, 0, -100, NaN, Infinity])(
        'should reject invalid debit amount: %s',
        async (amount) => {
            await expect(
                actualDebitWallet({
                    userId: 'user123',
                    amount,
                    session: walletSession,
                })
            ).rejects.toThrow('Invalid wallet debit amount');

            expect(mocks.userFindOneAndUpdate).not.toHaveBeenCalled();
        }
    );

    it.each([null, 0, -100, NaN, Infinity])(
        'should reject invalid credit amount: %s',
        async (amount) => {
            await expect(
                actualCreditWallet({
                    userId: 'user123',
                    amount,
                    session: walletSession,
                })
            ).rejects.toThrow('Invalid wallet credit amount');

            expect(mocks.userFindByIdAndUpdate).not.toHaveBeenCalled();
        }
    );

    it('should reject debit without an active transaction', async () => {
        await expect(
            actualDebitWallet({
                userId: 'user123',
                amount: 100,
                session: null,
            })
        ).rejects.toThrow('Active database transaction is required');

        expect(mocks.userFindOneAndUpdate).not.toHaveBeenCalled();
    });

    it('should reject credit without an active transaction', async () => {
        await expect(
            actualCreditWallet({
                userId: 'user123',
                amount: 100,
                session: null,
            })
        ).rejects.toThrow('Active database transaction is required');

        expect(mocks.userFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    it('should round debit amount to two decimal places', async () => {
        await actualDebitWallet({
            userId: 'user123',
            amount: 100.129,
            session: walletSession,
        });

        expect(mocks.userFindOneAndUpdate).toHaveBeenCalledWith(
            expect.any(Object),
            {
                $inc: { walletBalance: -100.13 },
            },
            expect.any(Object)
        );
    });

    it('should round credit amount to two decimal places', async () => {
        await actualCreditWallet({
            userId: 'user123',
            amount: 100.129,
            session: walletSession,
        });

        expect(mocks.userFindByIdAndUpdate).toHaveBeenCalledWith(
            'user123',
            {
                $inc: { walletBalance: 100.13 },
            },
            expect.any(Object)
        );
    });
});

let couponController;

beforeAll(async () => {
    couponController = await vi.importActual(
        '../src/controllers/couponController.js'
    );
});

const createCouponData = (overrides = {}) => ({
    code: 'SAVE10',
    campaign: 'Summer Sale',
    discountType: 'Percentage',
    discountValue: 10,
    minPurchase: 500,
    maxDiscount: 200,
    startDate: new Date(Date.now() - 86400000),
    expiryDate: new Date(Date.now() + 86400000),
    usageLimit: 100,
    isActive: true,
    usedCount: 0,
    reservedCount: 0,
    _id: 'coupon123',
    ...overrides,
});

const createCouponRequest = (body = {}) => ({
    body,
    params: { id: 'coupon123' },
    query: {},
    user: { _id: 'user123' },
});

describe('Coupon Controller Unit Tests', () => {
    describe('createCoupon', () => {
        it('should create a valid coupon', async () => {
            const req = createCouponRequest(createCouponData());
            const res = createResponse();
            const next = vi.fn();

            mocks.couponFindOne.mockResolvedValue(null);

            await couponController.createCoupon(req, res, next);

            expect(mocks.couponCreate).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(201);
        });

        it('should reject missing required fields', async () => {
            const req = createCouponRequest({});
            const res = createResponse();
            const next = vi.fn();

            await couponController.createCoupon(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(mocks.couponCreate).not.toHaveBeenCalled();
        });

        it('should reject an invalid discount type', async () => {
            const req = createCouponRequest(
                createCouponData({ discountType: 'Invalid' })
            );
            const res = createResponse();

            await couponController.createCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
            expect(mocks.couponCreate).not.toHaveBeenCalled();
        });

        it('should reject percentage discount above 100', async () => {
            const req = createCouponRequest(
                createCouponData({ discountValue: 110 })
            );
            const res = createResponse();

            await couponController.createCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should reject expiry date before start date', async () => {
            const req = createCouponRequest(
                createCouponData({
                    startDate: new Date('2027-01-10'),
                    expiryDate: new Date('2027-01-01'),
                })
            );
            const res = createResponse();

            await couponController.createCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should reject an existing coupon code', async () => {
            mocks.couponFindOne.mockResolvedValue({ _id: 'existing123' });

            const req = createCouponRequest(createCouponData());
            const res = createResponse();

            await couponController.createCoupon(req, res, vi.fn());

            expect(mocks.couponFindOne).toHaveBeenCalledWith({
                code: 'SAVE10',
            });
            expect(res.status).toHaveBeenCalledWith(400);
            expect(mocks.couponCreate).not.toHaveBeenCalled();
        });
    });

    describe('validateCoupon', () => {
        it('should apply a percentage discount successfully', async () => {
            mocks.couponFindOne.mockResolvedValue(createCouponData());

            const req = createCouponRequest({
                code: ' save10 ',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    couponCode: 'SAVE10',
                    discount: 100,
                })
            );
        });

        it('should apply maximum discount limit', async () => {
            mocks.couponFindOne.mockResolvedValue(
                createCouponData({ maxDiscount: 50 })
            );

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ discount: 50 })
            );
        });

        it('should apply a fixed discount', async () => {
            mocks.couponFindOne.mockResolvedValue(
                createCouponData({
                    discountType: 'Fixed',
                    discountValue: 150,
                })
            );

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ discount: 150 })
            );
        });

        it('should not allow discount greater than subtotal', async () => {
            mocks.couponFindOne.mockResolvedValue(
                createCouponData({
                    discountType: 'Fixed',
                    discountValue: 1000,
                })
            );

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 600,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({ discount: 600 })
            );
        });

        it('should reject an invalid subtotal', async () => {
            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 0,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
            expect(mocks.couponFindOne).not.toHaveBeenCalled();
        });

        it('should reject an inactive coupon', async () => {
            mocks.couponFindOne.mockResolvedValue(
                createCouponData({ isActive: false })
            );

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should reject an expired coupon', async () => {
            mocks.couponFindOne.mockResolvedValue(
                createCouponData({
                    expiryDate: new Date(Date.now() - 86400000),
                })
            );

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should reject when usage limit is reached', async () => {
            mocks.couponFindOne.mockResolvedValue(
                createCouponData({
                    usageLimit: 5,
                    usedCount: 3,
                    reservedCount: 2,
                })
            );

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should prevent reuse of an already used coupon', async () => {
            mocks.couponFindOne.mockResolvedValue(createCouponData());
            mocks.couponUsageFindOne.mockResolvedValue({
                status: 'Used',
            });

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 1000,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    message: 'You have already used this coupon',
                })
            );
        });

        it('should reject when subtotal is below minimum purchase', async () => {
            mocks.couponFindOne.mockResolvedValue(createCouponData());

            const req = createCouponRequest({
                code: 'SAVE10',
                subtotal: 300,
            });
            const res = createResponse();

            await couponController.validateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(400);
        });
    });

    describe('updateCoupon and deleteCoupon', () => {
        it('should update an existing coupon', async () => {
            const req = createCouponRequest({ discountValue: 20 });
            const res = createResponse();

            await couponController.updateCoupon(req, res, vi.fn());

            expect(mocks.couponFindByIdAndUpdate).toHaveBeenCalledWith(
                'coupon123',
                req.body,
                { new: true, runValidators: true }
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should return 404 when coupon is not found during update', async () => {
            mocks.couponFindByIdAndUpdate.mockResolvedValue(null);

            const req = createCouponRequest({});
            const res = createResponse();

            await couponController.updateCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should delete an existing coupon', async () => {
            const req = createCouponRequest();
            const res = createResponse();

            await couponController.deleteCoupon(req, res, vi.fn());

            expect(mocks.couponFindByIdAndDelete).toHaveBeenCalledWith(
                'coupon123'
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should return 404 when coupon is not found during deletion', async () => {
            mocks.couponFindByIdAndDelete.mockResolvedValue(null);

            const req = createCouponRequest();
            const res = createResponse();

            await couponController.deleteCoupon(req, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(404);
        });
    });
});

describe('Authentication Controller Unit Tests', () => {
    describe('registerUser', () => {
        it('should register a new user and send registration OTP', async () => {
            const user = createAuthUser();

            mocks.userFindOne.mockImplementation(() => createUserQuery(null));
            mocks.userCreate.mockResolvedValue(user);

            const req = {
                body: {
                    name: 'Alex Morgan',
                    email: ' ALEX@GMAIL.COM ',
                    phone: '9876543210',
                    password: 'password123',
                },
            };

            const res = createResponse();
            const next = vi.fn();

            await authController.registerUser(req, res, next);

            expect(mocks.userCreate).toHaveBeenCalledWith({
                name: 'Alex Morgan',
                email: 'alex@gmail.com',
                phone: '9876543210',
                password: 'password123',
            });

            expect(mocks.otpIssue).toHaveBeenCalledWith(
                expect.objectContaining({
                    email: 'alex@gmail.com',
                    purpose: 'registration',
                    userId: 'user123',
                })
            );

            expect(res.status).toHaveBeenCalledWith(202);
            expect(next).not.toHaveBeenCalled();
        });

        it('should reject an already verified email', async () => {
            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(createAuthUser())
            );

            const req = {
                body: {
                    name: 'Alex Morgan',
                    email: 'alex@gmail.com',
                    password: 'password123',
                },
            };

            const res = createResponse();
            const next = vi.fn();

            await authController.registerUser(req, res, next);

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    statusCode: 409,
                    field: 'email',
                })
            );

            expect(mocks.userCreate).not.toHaveBeenCalled();
            expect(mocks.otpIssue).not.toHaveBeenCalled();
        });

        it('should update an existing unverified account', async () => {
            const user = createAuthUser({
                isEmailVerified: false,
            });

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(user)
            );

            const req = {
                body: {
                    name: 'New Name',
                    email: 'alex@gmail.com',
                    phone: '9876543210',
                    password: 'newpassword123',
                },
            };

            const res = createResponse();

            await authController.registerUser(req, res, vi.fn());

            expect(user.name).toBe('New Name');
            expect(user.password).toBe('newpassword123');
            expect(user.save).toHaveBeenCalled();
            expect(mocks.userCreate).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(202);
        });
    });

    describe('verifyRegistrationOtp', () => {
        it('should verify email and sign in the user', async () => {
            const user = createAuthUser({
                isEmailVerified: false,
            });

            mocks.userFindById.mockResolvedValue(user);

            const req = {
                body: {
                    email: ' ALEX@GMAIL.COM ',
                    code: '123456',
                },
            };

            const res = createResponse();
            const next = vi.fn();

            await authController.verifyRegistrationOtp(req, res, next);

            expect(mocks.otpVerify).toHaveBeenCalledWith({
                email: 'alex@gmail.com',
                code: '123456',
                purpose: 'registration',
            });

            expect(user.isEmailVerified).toBe(true);
            expect(user.save).toHaveBeenCalled();

            expect(res.cookie).toHaveBeenCalledWith(
                'visionhub_user_token',
                expect.any(String),
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                })
            );

            expect(res.status).toHaveBeenCalledWith(200);
            expect(next).not.toHaveBeenCalled();
        });

        it('should reject OTP verification without a user ID', async () => {
            mocks.otpVerify.mockResolvedValue({
                userId: null,
            });

            const req = {
                body: {
                    email: 'alex@gmail.com',
                    code: '123456',
                },
            };

            const next = vi.fn();

            await authController.verifyRegistrationOtp(
                req,
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    statusCode: 400,
                })
            );
        });

        it('should reject a blocked account', async () => {
            mocks.userFindById.mockResolvedValue(
                createAuthUser({ isBlocked: true })
            );

            const req = {
                body: {
                    email: 'alex@gmail.com',
                    code: '123456',
                },
            };

            const next = vi.fn();

            await authController.verifyRegistrationOtp(
                req,
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    statusCode: 403,
                })
            );
        });
    });

    describe('loginUser', () => {
        it('should log in a verified customer successfully', async () => {
            const user = createAuthUser();

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(user)
            );

            const req = {
                body: {
                    email: ' ALEX@GMAIL.COM ',
                    password: 'password123',
                },
            };

            const res = createResponse();
            const next = vi.fn();

            await authController.loginUser(req, res, next);

            expect(mocks.userFindOne).toHaveBeenCalledWith({
                email: 'alex@gmail.com',
                role: 'user',
            });

            expect(user.comparePassword).toHaveBeenCalledWith(
                'password123'
            );

            expect(res.cookie).toHaveBeenCalledWith(
                'visionhub_user_token',
                expect.any(String),
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                })
            );

            expect(res.status).toHaveBeenCalledWith(200);
            expect(next).not.toHaveBeenCalled();
        });

        it('should reject invalid login credentials', async () => {
            const user = createAuthUser();

            user.comparePassword.mockResolvedValue(false);

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(user)
            );

            const req = {
                body: {
                    email: 'alex@gmail.com',
                    password: 'wrongpassword',
                },
            };

            const res = createResponse();
            const next = vi.fn();

            await authController.loginUser(req, res, next);

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    statusCode: 401,
                })
            );

            expect(res.cookie).not.toHaveBeenCalled();
        });

        it('should reject an unverified customer', async () => {
            const user = createAuthUser({
                isEmailVerified: false,
            });

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(user)
            );

            const next = vi.fn();

            await authController.loginUser(
                {
                    body: {
                        email: 'alex@gmail.com',
                        password: 'password123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    statusCode: 403,
                })
            );
        });

        it('should reject a blocked customer', async () => {
            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(
                    createAuthUser({ isBlocked: true })
                )
            );

            const next = vi.fn();

            await authController.loginUser(
                {
                    body: {
                        email: 'alex@gmail.com',
                        password: 'password123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({
                    statusCode: 403,
                })
            );
        });
    });
});

describe('Remaining Authentication Controller Unit Tests', () => {
    describe('resendRegistrationOtp', () => {
        it('should resend OTP for an unverified account', async () => {
            const user = createAuthUser({ isEmailVerified: false });
            mocks.userFindOne.mockImplementation(() => createUserQuery(user));

            const res = createResponse();

            await authController.resendRegistrationOtp(
                { body: { email: ' ALEX@GMAIL.COM ' } },
                res,
                vi.fn()
            );

            expect(mocks.otpIssue).toHaveBeenCalledWith({
                email: 'alex@gmail.com',
                purpose: 'registration',
                userId: 'user123',
            });
            expect(res.status).toHaveBeenCalledWith(202);
        });

        it('should not send OTP when account is already verified', async () => {
            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(createAuthUser())
            );

            const res = createResponse();

            await authController.resendRegistrationOtp(
                { body: { email: 'alex@gmail.com' } },
                res,
                vi.fn()
            );

            expect(mocks.otpIssue).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(202);
        });

        it('should return a generic response when account does not exist', async () => {
            const res = createResponse();

            await authController.resendRegistrationOtp(
                { body: { email: 'unknown@gmail.com' } },
                res,
                vi.fn()
            );

            expect(mocks.otpIssue).not.toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(202);
        });
    });

    describe('forgotPassword and resendPasswordResetOtp', () => {
        it('should send password reset OTP', async () => {
            const user = createAuthUser();
            mocks.userFindOne.mockImplementation(() => createUserQuery(user));

            const res = createResponse();

            await authController.forgotPassword(
                { body: { email: ' ALEX@GMAIL.COM ' } },
                res,
                vi.fn()
            );

            expect(mocks.otpIssue).toHaveBeenCalledWith({
                email: 'alex@gmail.com',
                purpose: 'password-reset',
                userId: 'user123',
            });
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should reject password reset when account does not exist', async () => {
            const next = vi.fn();

            await authController.forgotPassword(
                { body: { email: 'unknown@gmail.com' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 404 })
            );
            expect(mocks.otpIssue).not.toHaveBeenCalled();
        });

        it('should reject password reset for Google accounts', async () => {
            const user = createAuthUser({ googleId: 'google123' });
            mocks.userFindOne.mockImplementation(() => createUserQuery(user));

            const next = vi.fn();

            await authController.forgotPassword(
                { body: { email: 'alex@gmail.com' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
            expect(mocks.otpIssue).not.toHaveBeenCalled();
        });

        it('should resend password reset OTP', async () => {
            const user = createAuthUser();
            mocks.userFindOne.mockImplementation(() => createUserQuery(user));

            const res = createResponse();

            await authController.resendPasswordResetOtp(
                { body: { email: 'alex@gmail.com' } },
                res,
                vi.fn()
            );

            expect(mocks.otpIssue).toHaveBeenCalledWith({
                email: 'alex@gmail.com',
                purpose: 'password-reset',
                userId: 'user123',
            });
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should reject password OTP resend for Google accounts', async () => {
            const user = createAuthUser({ googleId: 'google123' });
            mocks.userFindOne.mockImplementation(() => createUserQuery(user));

            const next = vi.fn();

            await authController.resendPasswordResetOtp(
                { body: { email: 'alex@gmail.com' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
            expect(mocks.otpIssue).not.toHaveBeenCalled();
        });

        it('should verify password reset OTP and return a reset token', async () => {
            const res = createResponse();

            await authController.verifyPasswordResetOtp(
                {
                    body: {
                        email: 'alex@gmail.com',
                        code: '123456',
                    },
                },
                res,
                vi.fn()
            );

            expect(mocks.otpVerify).toHaveBeenCalledWith({
                email: 'alex@gmail.com',
                code: '123456',
                purpose: 'password-reset',
            });

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    resetToken: expect.any(String),
                })
            );
        });
    });

    describe('resetPassword', () => {
        it('should reject missing reset token or password', async () => {
            const next = vi.fn();

            await authController.resetPassword(
                { body: { resetToken: '', newPassword: '' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject a password shorter than 8 characters', async () => {
            const next = vi.fn();

            await authController.resetPassword(
                {
                    body: {
                        resetToken: 'token',
                        newPassword: 'short',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject a password containing spaces', async () => {
            const next = vi.fn();

            await authController.resetPassword(
                {
                    body: {
                        resetToken: 'token',
                        newPassword: 'password 123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject an invalid reset token', async () => {
            const next = vi.fn();

            await authController.resetPassword(
                {
                    body: {
                        resetToken: 'invalid-token',
                        newPassword: 'newpassword123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject a token with the wrong purpose', async () => {
            const token = jwt.sign(
                { sub: 'user123', purpose: 'login' },
                process.env.JWT_SECRET
            );

            const next = vi.fn();

            await authController.resetPassword(
                {
                    body: {
                        resetToken: token,
                        newPassword: 'newpassword123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject password reset for a Google account', async () => {
            const token = jwt.sign(
                { sub: 'user123', purpose: 'password-reset' },
                process.env.JWT_SECRET
            );

            const user = createAuthUser({ googleId: 'google123' });
            mocks.userFindById.mockImplementation(() => createUserQuery(user));

            const next = vi.fn();

            await authController.resetPassword(
                {
                    body: {
                        resetToken: token,
                        newPassword: 'newpassword123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
            expect(user.save).not.toHaveBeenCalled();
        });

        it('should reset password successfully', async () => {
            const token = jwt.sign(
                { sub: 'user123', purpose: 'password-reset' },
                process.env.JWT_SECRET
            );

            const user = createAuthUser();
            mocks.userFindById.mockImplementation(() => createUserQuery(user));

            const res = createResponse();

            await authController.resetPassword(
                {
                    body: {
                        resetToken: token,
                        newPassword: 'newpassword123',
                    },
                },
                res,
                vi.fn()
            );

            expect(mocks.userFindById).toHaveBeenCalledWith('user123');
            expect(user.password).toBe('newpassword123');
            expect(user.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('changePassword', () => {
        it('should reject missing password fields', async () => {
            const next = vi.fn();

            await authController.changePassword(
                { body: {}, user: { _id: 'user123' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject a new password shorter than 8 characters', async () => {
            const next = vi.fn();

            await authController.changePassword(
                {
                    body: {
                        currentPassword: 'password123',
                        newPassword: 'short',
                    },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject a new password containing spaces', async () => {
            const next = vi.fn();

            await authController.changePassword(
                {
                    body: {
                        currentPassword: 'password123',
                        newPassword: 'new password123',
                    },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject accounts without a password', async () => {
            const user = createAuthUser({ password: null });
            mocks.userFindById.mockImplementation(() => createUserQuery(user));

            const next = vi.fn();

            await authController.changePassword(
                {
                    body: {
                        currentPassword: 'password123',
                        newPassword: 'newpassword123',
                    },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject an incorrect current password', async () => {
            const user = createAuthUser();
            user.comparePassword.mockResolvedValue(false);
            mocks.userFindById.mockImplementation(() => createUserQuery(user));

            const next = vi.fn();

            await authController.changePassword(
                {
                    body: {
                        currentPassword: 'wrongpassword',
                        newPassword: 'newpassword123',
                    },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
            expect(user.save).not.toHaveBeenCalled();
        });

        it('should change password successfully', async () => {
            const user = createAuthUser();
            mocks.userFindById.mockImplementation(() => createUserQuery(user));

            const res = createResponse();

            await authController.changePassword(
                {
                    body: {
                        currentPassword: 'password123',
                        newPassword: 'newpassword123',
                    },
                    user: { _id: 'user123' },
                },
                res,
                vi.fn()
            );

            expect(user.password).toBe('newpassword123');
            expect(user.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('requestEmailChangeOtp', () => {
        it('should reject the current email address', async () => {
            const next = vi.fn();

            await authController.requestEmailChangeOtp(
                {
                    body: { email: 'ALEX@GMAIL.COM' },
                    user: { _id: 'user123', email: 'alex@gmail.com' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
            expect(mocks.otpIssue).not.toHaveBeenCalled();
        });

        it('should reject an email already registered by another user', async () => {
            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(createAuthUser({ _id: 'anotherUser' }))
            );

            const next = vi.fn();

            await authController.requestEmailChangeOtp(
                {
                    body: { email: 'other@gmail.com' },
                    user: { _id: 'user123', email: 'alex@gmail.com' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 409 })
            );
            expect(mocks.otpIssue).not.toHaveBeenCalled();
        });

        it('should send email change OTP successfully', async () => {
            const res = createResponse();

            await authController.requestEmailChangeOtp(
                {
                    body: { email: ' NEW@GMAIL.COM ' },
                    user: { _id: 'user123', email: 'alex@gmail.com' },
                },
                res,
                vi.fn()
            );

            expect(mocks.otpIssue).toHaveBeenCalledWith({
                email: 'new@gmail.com',
                purpose: 'email-change',
                userId: 'user123',
            });
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('verifyEmailChangeOtp', () => {
        it('should reject an OTP belonging to another user', async () => {
            mocks.otpVerify.mockResolvedValue({ userId: 'anotherUser' });

            const next = vi.fn();

            await authController.verifyEmailChangeOtp(
                {
                    body: { email: 'new@gmail.com', code: '123456' },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 403 })
            );
            expect(mocks.userFindById).not.toHaveBeenCalled();
        });

        it('should reject when the user no longer exists', async () => {
            mocks.userFindById.mockResolvedValue(null);

            const next = vi.fn();

            await authController.verifyEmailChangeOtp(
                {
                    body: { email: 'new@gmail.com', code: '123456' },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 404 })
            );
        });

        it('should reject an email already used by another account', async () => {
            const user = createAuthUser();
            mocks.userFindById.mockResolvedValue(user);
            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(createAuthUser({ _id: 'anotherUser' }))
            );

            const next = vi.fn();

            await authController.verifyEmailChangeOtp(
                {
                    body: { email: 'new@gmail.com', code: '123456' },
                    user: { _id: 'user123' },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 409 })
            );
            expect(user.save).not.toHaveBeenCalled();
        });

        it('should change email successfully', async () => {
            const user = createAuthUser();
            mocks.userFindById.mockResolvedValue(user);

            const res = createResponse();

            await authController.verifyEmailChangeOtp(
                {
                    body: { email: ' NEW@GMAIL.COM ', code: '123456' },
                    user: { _id: 'user123' },
                },
                res,
                vi.fn()
            );

            expect(mocks.otpVerify).toHaveBeenCalledWith({
                email: 'new@gmail.com',
                code: '123456',
                purpose: 'email-change',
            });
            expect(user.email).toBe('new@gmail.com');
            expect(user.isEmailVerified).toBe(true);
            expect(user.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('googleAuth', () => {
        const googleProfile = {
            sub: 'google123',
            email: 'alex@gmail.com',
            email_verified: true,
            name: 'Alex Morgan',
            picture: 'https://example.com/photo=s96-c',
        };

        const mockGoogleProfile = (profile = googleProfile) => {
            mocks.googleVerify.mockResolvedValue({
                getPayload: () => profile,
            });
        };

        it('should reject a missing Google credential', async () => {
            const next = vi.fn();

            await authController.googleAuth(
                { body: {} },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 400 })
            );
        });

        it('should reject an invalid Google token', async () => {
            mocks.googleVerify.mockRejectedValue(new Error('Invalid token'));

            const next = vi.fn();

            await authController.googleAuth(
                { body: { credential: 'invalid-token' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 401 })
            );
        });

        it('should reject an unverified Google profile', async () => {
            mockGoogleProfile({
                ...googleProfile,
                email_verified: false,
            });

            const next = vi.fn();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 401 })
            );
        });

        it('should create a new customer account', async () => {
            mockGoogleProfile();

            const user = createAuthUser({
                googleId: 'google123',
                profileImage: 'https://example.com/photo=s400-c',
            });

            mocks.userFindOne
                .mockImplementationOnce(() => createUserQuery(null))
                .mockImplementationOnce(() => createUserQuery(null));

            mocks.userCreate.mockResolvedValue(user);

            const res = createResponse();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                res,
                vi.fn()
            );

            expect(mocks.userCreate).toHaveBeenCalledWith({
                name: 'Alex Morgan',
                email: 'alex@gmail.com',
                role: 'user',
                googleId: 'google123',
                isEmailVerified: true,
                profileImage: 'https://example.com/photo=s400-c',
            });
            expect(res.cookie).toHaveBeenCalledWith(
                'visionhub_user_token',
                expect.any(String),
                expect.objectContaining({ httpOnly: true })
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should link Google to an existing customer account', async () => {
            mockGoogleProfile();

            const user = createAuthUser({ profileImage: '' });

            mocks.userFindOne
                .mockImplementationOnce(() => createUserQuery(null))
                .mockImplementationOnce(() => createUserQuery(user));

            const res = createResponse();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                res,
                vi.fn()
            );

            expect(user.googleId).toBe('google123');
            expect(user.isEmailVerified).toBe(true);
            expect(user.profileImage).toBe('https://example.com/photo=s400-c');
            expect(user.save).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should reject an admin account using Google customer login', async () => {
            mockGoogleProfile();

            mocks.userFindOne.mockImplementationOnce(() =>
                createUserQuery(createAuthUser({ role: 'admin' }))
            );

            const next = vi.fn();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 403 })
            );
        });

        it('should reject an email belonging to an admin account', async () => {
            mockGoogleProfile();

            mocks.userFindOne
                .mockImplementationOnce(() => createUserQuery(null))
                .mockImplementationOnce(() =>
                    createUserQuery(createAuthUser({ role: 'admin' }))
                );

            const next = vi.fn();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 403 })
            );
        });

        it('should reject a blocked existing account', async () => {
            mockGoogleProfile();

            mocks.userFindOne
                .mockImplementationOnce(() => createUserQuery(null))
                .mockImplementationOnce(() =>
                    createUserQuery(createAuthUser({ isBlocked: true }))
                );

            const next = vi.fn();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 403 })
            );
        });

        it('should reject an email linked to another Google account', async () => {
            mockGoogleProfile();

            mocks.userFindOne
                .mockImplementationOnce(() => createUserQuery(null))
                .mockImplementationOnce(() =>
                    createUserQuery(
                        createAuthUser({ googleId: 'differentGoogleId' })
                    )
                );

            const next = vi.fn();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 409 })
            );
        });

        it('should sign in an already linked Google account', async () => {
            mockGoogleProfile();

            const user = createAuthUser({ googleId: 'google123' });

            mocks.userFindOne.mockImplementationOnce(() =>
                createUserQuery(user)
            );

            const res = createResponse();

            await authController.googleAuth(
                { body: { credential: 'google-token' } },
                res,
                vi.fn()
            );

            expect(mocks.userFindOne).toHaveBeenCalledTimes(1);
            expect(mocks.userCreate).not.toHaveBeenCalled();
            expect(res.cookie).toHaveBeenCalledWith(
                'visionhub_user_token',
                expect.any(String),
                expect.objectContaining({ httpOnly: true })
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });

    describe('loginAdmin', () => {
        it('should log in an admin successfully', async () => {
            const admin = createAuthUser({ role: 'admin' });

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(admin)
            );

            const res = createResponse();

            await authController.loginAdmin(
                {
                    body: {
                        email: ' ADMIN@GMAIL.COM ',
                        password: 'password123',
                    },
                },
                res,
                vi.fn()
            );

            expect(mocks.userFindOne).toHaveBeenCalledWith({
                email: 'admin@gmail.com',
                role: 'admin',
            });

            expect(res.cookie).toHaveBeenCalledWith(
                'visionhub_admin_token',
                expect.any(String),
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                    path: '/',
                })
            );

            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should reject invalid admin credentials', async () => {
            const admin = createAuthUser({ role: 'admin' });
            admin.comparePassword.mockResolvedValue(false);

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(admin)
            );

            const next = vi.fn();

            await authController.loginAdmin(
                {
                    body: {
                        email: 'admin@gmail.com',
                        password: 'wrongpassword',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 401 })
            );
        });

        it('should reject a blocked admin', async () => {
            const admin = createAuthUser({
                role: 'admin',
                isBlocked: true,
            });

            mocks.userFindOne.mockImplementation(() =>
                createUserQuery(admin)
            );

            const next = vi.fn();

            await authController.loginAdmin(
                {
                    body: {
                        email: 'admin@gmail.com',
                        password: 'password123',
                    },
                },
                createResponse(),
                next
            );

            expect(next).toHaveBeenCalledWith(
                expect.objectContaining({ statusCode: 403 })
            );
        });
    });

    describe('getCurrentUser and getCurrentAdmin', () => {
        it('should return the current customer details', () => {
            const user = createAuthUser({
                addresses: [],
                dateOfBirth: null,
                gender: 'Male',
            });

            const res = createResponse();

            authController.getCurrentUser({ user }, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    user: expect.objectContaining({
                        id: 'user123',
                        email: 'alex@gmail.com',
                        role: 'user',
                    }),
                })
            );
        });

        it('should return the current admin details', async () => {
            const admin = createAuthUser({ role: 'admin' });
            const res = createResponse();

            await authController.getCurrentAdmin(
                { user: admin },
                res,
                vi.fn()
            );

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    admin: expect.objectContaining({
                        id: 'user123',
                        role: 'admin',
                    }),
                })
            );
        });
    });

    describe('logoutUser and logoutAdmin', () => {
        it('should clear the customer authentication cookie', async () => {
            const res = createResponse();

            await authController.logoutUser({}, res, vi.fn());

            expect(res.clearCookie).toHaveBeenCalledWith(
                'visionhub_user_token',
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                    path: '/',
                })
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('should clear the admin authentication cookie', async () => {
            const res = createResponse();

            await authController.logoutAdmin({}, res, vi.fn());

            expect(res.clearCookie).toHaveBeenCalledWith(
                'visionhub_admin_token',
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                    path: '/',
                })
            );
            expect(res.status).toHaveBeenCalledWith(200);
        });
    });
});
