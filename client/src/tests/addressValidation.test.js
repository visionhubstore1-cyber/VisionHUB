
import { describe, it, expect } from 'vitest';
import { validateAddress } from '../utils/addressValidation';

const validAddress = {
    recipientName: 'Alex Morgan',
    phone: '9876543210',
    addressLine: '12 Main Road, Near Park',
    city: 'Kochi',
    state: 'Kerala',
    postalCode: '682001',
    country: 'India'
};

describe('Address Validation', () => {
    it('should accept a valid address', () => {
        expect(validateAddress(validAddress)).toEqual({});
    });

    it('should reject an empty recipient name', () => {
        const address = { ...validAddress, recipientName: '   ' };

        expect(validateAddress(address).recipientName).toBe(
            'Enter a valid recipient name.'
        );
    });

    it('should reject numbers in the recipient name', () => {
        const address = { ...validAddress, recipientName: 'Alex123' };

        expect(validateAddress(address).recipientName).toBe(
            'Enter a valid recipient name.'
        );
    });

    it('should reject a recipient name shorter than 2 characters', () => {
        const address = { ...validAddress, recipientName: 'A' };

        expect(validateAddress(address).recipientName).toBe(
            'Enter a valid recipient name.'
        );
    });

    it('should reject a recipient name longer than 80 characters', () => {
        const address = {
            ...validAddress,
            recipientName: 'A'.repeat(81)
        };

        expect(validateAddress(address).recipientName).toBe(
            'Enter a valid recipient name.'
        );
    });

    it('should reject special characters in the recipient name', () => {
        const address = { ...validAddress, recipientName: 'Alex@' };

        expect(validateAddress(address).recipientName).toBe(
            'Enter a valid recipient name.'
        );
    });

    it('should reject an invalid phone number', () => {
        const address = { ...validAddress, phone: '1234567890' };

        expect(validateAddress(address).phone).toBe(
            'Enter a valid 10-digit mobile number.'
        );
    });

    it('should reject a phone number with less than 10 digits', () => {
        const address = { ...validAddress, phone: '987654321' };

        expect(validateAddress(address).phone).toBe(
            'Enter a valid 10-digit mobile number.'
        );
    });

    it('should reject a phone number with more than 10 digits', () => {
        const address = { ...validAddress, phone: '98765432101' };

        expect(validateAddress(address).phone).toBe(
            'Enter a valid 10-digit mobile number.'
        );
    });

    it('should reject a phone number starting with 5', () => {
        const address = { ...validAddress, phone: '5876543210' };

        expect(validateAddress(address).phone).toBe(
            'Enter a valid 10-digit mobile number.'
        );
    });

    it('should reject an address shorter than 5 characters', () => {
        const address = { ...validAddress, addressLine: 'Road' };

        expect(validateAddress(address).addressLine).toBe(
            'Enter a valid address.'
        );
    });

    it('should accept an address with exactly 5 characters', () => {
        const address = { ...validAddress, addressLine: 'Roads' };

        expect(validateAddress(address).addressLine).toBeUndefined();
    });

    it('should reject an address longer than 200 characters', () => {
        const address = {
            ...validAddress,
            addressLine: 'A'.repeat(201)
        };

        expect(validateAddress(address).addressLine).toBe(
            'Enter a valid address.'
        );
    });

    it('should accept an address with exactly 200 characters', () => {
        const address = {
            ...validAddress,
            addressLine: 'A'.repeat(200)
        };

        expect(validateAddress(address).addressLine).toBeUndefined();
    });

    it('should reject invalid characters in the address', () => {
        const address = {
            ...validAddress,
            addressLine: '12 Main Road @ Kochi'
        };

        expect(validateAddress(address).addressLine).toBe(
            'Enter a valid address.'
        );
    });

    it('should reject an invalid city name', () => {
        const address = { ...validAddress, city: 'Kochi123' };

        expect(validateAddress(address).city).toBe(
            'Enter a valid city name.'
        );
    });

    it('should reject an empty city name', () => {
        const address = { ...validAddress, city: '   ' };

        expect(validateAddress(address).city).toBe(
            'Enter a valid city name.'
        );
    });

    it('should reject an invalid state name', () => {
        const address = { ...validAddress, state: 'Kerala123' };

        expect(validateAddress(address).state).toBe(
            'Enter a valid state name.'
        );
    });

    it('should reject special characters in the state name', () => {
        const address = { ...validAddress, state: 'Kerala@' };

        expect(validateAddress(address).state).toBe(
            'Enter a valid state name.'
        );
    });

    it('should reject a PIN code starting with zero', () => {
        const address = { ...validAddress, postalCode: '082001' };

        expect(validateAddress(address).postalCode).toBe(
            'Enter a valid 6-digit PIN code.'
        );
    });

    it('should reject a PIN code with less than 6 digits', () => {
        const address = { ...validAddress, postalCode: '68201' };

        expect(validateAddress(address).postalCode).toBe(
            'Enter a valid 6-digit PIN code.'
        );
    });

    it('should reject a PIN code with more than 6 digits', () => {
        const address = { ...validAddress, postalCode: '6820012' };

        expect(validateAddress(address).postalCode).toBe(
            'Enter a valid 6-digit PIN code.'
        );
    });

    it('should reject letters in the PIN code', () => {
        const address = { ...validAddress, postalCode: 'ABCDEF' };

        expect(validateAddress(address).postalCode).toBe(
            'Enter a valid 6-digit PIN code.'
        );
    });

    it('should reject an empty country', () => {
        const address = { ...validAddress, country: '   ' };

        expect(validateAddress(address).country).toBe(
            'Country is required.'
        );
    });

    it('should accept valid values with surrounding spaces', () => {
        const address = {
            ...validAddress,
            recipientName: ' Alex Morgan ',
            phone: ' 9876543210 ',
            addressLine: ' 12 Main Road ',
            city: ' Kochi ',
            state: ' Kerala ',
            postalCode: ' 682001 ',
            country: ' India '
        };

        expect(validateAddress(address)).toEqual({});
    });
});
