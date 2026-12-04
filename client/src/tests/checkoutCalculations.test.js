
import { describe, it, expect } from "vitest";
import {
    calculateSubtotal,
    calculateDeliveryCharge,
    calculateFinalAmount,
    calculateOriginalSubtotal,
    calculateOfferDiscount,
    calculateFinalDiscount
} from "../utils/checkoutCalculations";

describe("calculateSubtotal", () => {
    it("should calculate subtotal correctly", () => {
        const orderItems = [
            {
                price: 2399,
                finalPrice: 2399,
                quantity: 2
            }
        ];

        const result = calculateSubtotal(orderItems);

        expect(result).toBe(4798);
    });

    it("should use finalPrice when offer is available", () => {
        const orderItems = [
            {
                price: 2399,
                finalPrice: 1999,
                quantity: 2
            }
        ];

        const result = calculateSubtotal(orderItems);

        expect(result).toBe(3998);
    });

    it("should use price when finalPrice is not available", () => {
        const orderItems = [
            {
                price: 500,
                quantity: 2
            }
        ];

        const result = calculateSubtotal(orderItems);

        expect(result).toBe(1000);
    });

    it("should return 0 when cart is empty", () => {
        const orderItems = [];

        const result = calculateSubtotal(orderItems);

        expect(result).toBe(0);
    });

    it("should calculate subtotal for multiple products", () => {
        const orderItems = [
            { price: 500, finalPrice: 400, quantity: 2 },
            { price: 300, quantity: 1 }
        ];

        const result = calculateSubtotal(orderItems);

        expect(result).toBe(1100);
    }); 

});

describe("calculateDeliveryCharge", () => {
    it("should return delivery charge when subtotal is below 1000", () => {
        const result = calculateDeliveryCharge(500, 50);

        expect(result).toBe(50);
    });

    it("should return 0 when subtotal is 1000 or above", () => {
        const result = calculateDeliveryCharge(1000, 50);

        expect(result).toBe(0);
    });

    it("should return 0 when subtotal is 0", () => {
        const result = calculateDeliveryCharge(0, 50);

        expect(result).toBe(0);
    });

    it("should return delivery charge when subtotal is 999", () => {
        const result = calculateDeliveryCharge(999, 50);

        expect(result).toBe(50);
    });

});

describe("calculateFinalAmount", () => {
    it("should calculate final amount correctly", () => {
        const result = calculateFinalAmount(2000, 0, 200);

        expect(result).toBe(1800);
    });

    it("should include delivery charge in final amount", () => {
        const result = calculateFinalAmount(500, 50, 100);

        expect(result).toBe(450);
    });

    it("should calculate final amount when there is no discount", () => {
        const result = calculateFinalAmount(1000, 0, 0);

        expect(result).toBe(1000);
    });

    it("should calculate subtotal with delivery charge and coupon discount", () => {
        const result = calculateFinalAmount(900, 50, 100);

        expect(result).toBe(850);
    });

});

describe("calculateOriginalSubtotal", () => {
    it("should calculate original subtotal correctly", () => {
        const orderItems = [
            { price: 2399, quantity: 2 }
        ];

        const result = calculateOriginalSubtotal(orderItems);

        expect(result).toBe(4798);
    });

    it("should return 0 when cart is empty", () => {
        const result = calculateOriginalSubtotal([]);

        expect(result).toBe(0);
    });

    it("should calculate original subtotal for multiple products", () => {
        const orderItems = [
            { price: 500, quantity: 2 },
            { price: 300, quantity: 1 }
        ];

        const result = calculateOriginalSubtotal(orderItems);

        expect(result).toBe(1300);
    });

});

describe("calculateOfferDiscount", () => {
    it("should calculate offer discount correctly", () => {
        const orderItems = [
            { discountAmount: 400, quantity: 2 }
        ];

        const result = calculateOfferDiscount(orderItems);

        expect(result).toBe(800);
    });

    it("should return 0 when offer discount is unavailable", () => {
        const orderItems = [
            { price: 500, quantity: 2 }
        ];

        const result = calculateOfferDiscount(orderItems);

        expect(result).toBe(0);
    });

    it("should calculate offer discount for multiple products", () => {
        const orderItems = [
            { discountAmount: 100, quantity: 2 },
            { discountAmount: 50, quantity: 3 }
        ];

        const result = calculateOfferDiscount(orderItems);

        expect(result).toBe(350);
    });    
});

describe("calculateFinalDiscount", () => {
    it("should return coupon discount when it is below subtotal", () => {
        const result = calculateFinalDiscount(200, 1000);

        expect(result).toBe(200);
    });

    it("should not allow discount to exceed subtotal", () => {
        const result = calculateFinalDiscount(1200, 1000);

        expect(result).toBe(1000);
    });
    it("should return 0 when subtotal is 0", () => {
        const result = calculateFinalDiscount(200, 0);

        expect(result).toBe(0);
    });

    it("should return the same amount when discount equals subtotal", () => {
        const result = calculateFinalDiscount(500, 500);

        expect(result).toBe(500);
    });

});
