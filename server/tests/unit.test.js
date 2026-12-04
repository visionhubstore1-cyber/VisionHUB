
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validationResult } from 'express-validator';
import { registerValidation } from '../src/middleware/authValidators.js';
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
        updateOne: mocks.couponUpdate,
    },
}));

vi.mock('../src/models/couponUsage.js', () => ({
    default: {
        findOneAndUpdate: mocks.couponUsageUpdate,
    },
}));

vi.mock('../src/controllers/productController.js', () => ({
    decreaseStock: mocks.decreaseStock,
}));

vi.mock('../src/services/walletService.js', () => ({
    creditWallet: mocks.creditWallet,
}));

vi.mock('mongoose', () => ({
    default: { startSession: mocks.startSession },
}));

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
    };

    res.status.mockReturnValue(res);
    res.json.mockReturnValue(res);

    return res;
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

            const signature =createHmac('sha256', 'test_secret')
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

            const signature =createHmac('sha256', 'test_secret')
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