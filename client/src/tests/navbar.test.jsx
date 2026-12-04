
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Navbar from '../components/navbar.jsx';
import cartContext from '../Context/cartContext';
import authContext from '../Context/authContext';

const renderNavbar = ({ user = null, cartCount = 0, wishlistCount = 0 } = {}) => {
    const setWishlistCount = vi.fn();

    render(
        <MemoryRouter>
            <cartContext.Provider
                value={{ cartCount, wishlistCount, setWishlistCount }}
            >
                <authContext.Provider value={{ user }}>
                    <Navbar />
                </authContext.Provider>
            </cartContext.Provider>
        </MemoryRouter>
    );

    return { setWishlistCount };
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
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ wishlist: { products: [] } }),
        });

        renderNavbar();

        expect(screen.getByRole('link', { name: 'VisionHUB' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Products' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'My Orders' })).toBeTruthy();
        expect(screen.getByRole('link', { name: /Wishlist/ })).toBeTruthy();
        expect(screen.getByRole('link', { name: /Cart/ })).toBeTruthy();
    });

    it('should display cart and wishlist counts', () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ wishlist: { products: [] } }),
        });

        renderNavbar({ cartCount: 3, wishlistCount: 5 });

        expect(screen.getByText('3')).toBeTruthy();
        expect(screen.getByText('5')).toBeTruthy();
    });

    it('should show Sign in and Sign up for guests', () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ wishlist: { products: [] } }),
        });

        renderNavbar();

        expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Sign up' })).toBeTruthy();
    });

    it('should reset wishlist count when user is logged out', async () => {
        const { setWishlistCount } = renderNavbar();

        await waitFor(() => {
            expect(setWishlistCount).toHaveBeenCalledWith(0);
        });
    });

    it('should not fetch wishlist for guests', () => {
        renderNavbar();

        expect(fetch).not.toHaveBeenCalled();
    });

    it('should fetch wishlist count for logged-in users', async () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                wishlist: {
                    products: ['product1', 'product2', 'product3'],
                },
            }),
        });

        const { setWishlistCount } = renderNavbar({
            user: { name: 'Shibi Suresh' },
        });

        await waitFor(() => {
            expect(setWishlistCount).toHaveBeenCalledWith(3);
        });

        expect(fetch).toHaveBeenCalledWith(
            'http://localhost:5000/api/wishlist',
            { credentials: 'include' }
        );
    });

    it('should set wishlist count to zero when wishlist is empty', async () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                wishlist: { products: [] },
            }),
        });

        const { setWishlistCount } = renderNavbar({
            user: { name: 'Shibi Suresh' },
        });

        await waitFor(() => {
            expect(setWishlistCount).toHaveBeenCalledWith(0);
        });
    });

    it('should display user name and profile initials', () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ wishlist: { products: [] } }),
        });

        renderNavbar({
            user: { name: 'Shibi Suresh' },
        });

        expect(screen.getByText('Shibi Suresh')).toBeTruthy();
        expect(screen.getByText('SS')).toBeTruthy();
        expect(screen.getByRole('link', { name: /Shibi Suresh/ })).toBeTruthy();
    });

    it('should display profile image when available', () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ wishlist: { products: [] } }),
        });

        renderNavbar({
            user: {
                name: 'Shibi Suresh',
                profileImage: '/uploads/profile.webp',
            },
        });

        expect(
            screen.getByRole('img', { name: 'Shibi Suresh profile' })
        ).toBeTruthy();
    });

    it('should handle wishlist API network error', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
        fetch.mockRejectedValue(new Error('Network error'));

        renderNavbar({
            user: { name: 'Shibi Suresh' },
        });

        await waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(1);
        });
    });
});

