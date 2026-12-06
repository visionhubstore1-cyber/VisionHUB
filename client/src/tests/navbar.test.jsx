
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Navbar from '../components/navbar.jsx';
import cartContext from '../Context/cartContext';
import authContext from '../Context/authContext';

const renderNavbar = ({
    user = null,
    cartCount = 0,
    wishlistCount = 0
} = {}) => {
    render(
        <MemoryRouter>
            <cartContext.Provider
                value={{ cartCount, wishlistCount }}
            >
                <authContext.Provider value={{ user }}>
                    <Navbar />
                </authContext.Provider>
            </cartContext.Provider>
        </MemoryRouter>
    );
};

beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('Navbar', () => {
    it('should render all navigation links', () => {
        renderNavbar();

        expect(screen.getByRole('link', { name: 'VisionHUB' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Products' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'My Orders' })).toBeTruthy();
        expect(screen.getByRole('link', { name: /Wishlist/ })).toBeTruthy();
        expect(screen.getByRole('link', { name: /Cart/ })).toBeTruthy();
    });

    it('should display cart and wishlist counts from context', () => {
        renderNavbar({
            cartCount: 3,
            wishlistCount: 5
        });

        expect(screen.getByText('3')).toBeTruthy();
        expect(screen.getByText('5')).toBeTruthy();
    });

    it('should show Sign in and Sign up for guests', () => {
        renderNavbar();

        expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Sign up' })).toBeTruthy();
    });

    it('should display zero wishlist count when logged out', () => {
        renderNavbar({
            wishlistCount: 0
        });

        expect(
                screen.getAllByText('0')
            ).toHaveLength(2);
        expect(fetch).not.toHaveBeenCalled();
    });

    it('should not fetch wishlist for guests', () => {
        renderNavbar();

        expect(fetch).not.toHaveBeenCalled();
    });

    it('should display the wishlist count provided by context for logged-in users', () => {
        renderNavbar({
            user: { name: 'Shibi Suresh' },
            wishlistCount: 3
        });

        expect(screen.getByText('3')).toBeTruthy();
        expect(fetch).not.toHaveBeenCalled();
    });

    it('should display zero when the wishlist count from context is zero', () => {
        renderNavbar({
            user: { name: 'Shibi Suresh' },
            wishlistCount: 0
        });

        expect(screen.getAllByText('0')).toHaveLength(2); 
        expect(fetch).not.toHaveBeenCalled();
    });

    it('should display user name and profile initials', () => {
        renderNavbar({
            user: { name: 'Shibi Suresh' }
        });

        expect(screen.getByText('Shibi Suresh')).toBeTruthy();
        expect(screen.getByText('SS')).toBeTruthy();
        expect(screen.getByRole('link', { name: /Shibi Suresh/ })).toBeTruthy();
    });

    it('should display profile image when available', () => {
        renderNavbar({
            user: {
                name: 'Shibi Suresh',
                profileImage: '/uploads/profile.webp'
            }
        });

        expect(
            screen.getByRole('img', { name: 'Shibi Suresh profile' })
        ).toBeTruthy();
    });

    it('should not fetch wishlist or handle wishlist API errors in Navbar', () => {
        renderNavbar({
            user: { name: 'Shibi Suresh' }
        });

        expect(fetch).not.toHaveBeenCalled();
    });
});
