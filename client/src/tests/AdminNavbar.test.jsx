
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import AdminNavbar from '../components/AdminNavbar.jsx';

const LocationDisplay = () => {
    const location = useLocation();
    return <p>Current path: {location.pathname}</p>;
};

const renderAdminNavbar = (initialPath = '/admin/dashboard') => {
    return render(
        <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
                <Route
                    path="*"
                    element={
                        <>
                            <AdminNavbar />
                            <LocationDisplay />
                        </>
                    }
                />
            </Routes>
        </MemoryRouter>
    );
};

describe('AdminNavbar', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({}),
            })
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should display admin brand and role', () => {
        renderAdminNavbar();

        expect(screen.getByText('VisionHUB')).toBeTruthy();
        expect(screen.getByText('OPERATIONS CORE')).toBeTruthy();
        expect(screen.getByText('ADMIN')).toBeTruthy();
    });

    it('should render all admin navigation links', () => {
        renderAdminNavbar();

        const menuItems = [
            'Dashboard',
            'Customers',
            'Products',
            'Category',
            'Coupon',
            'Offer',
            'Orders',
            'Reviews',
        ];

        menuItems.forEach((item) => {
            expect(screen.getByRole('link', { name: item })).toBeTruthy();
        });
    });

    it('should highlight the active Dashboard link', () => {
        renderAdminNavbar('/admin/dashboard');

        expect(
            screen.getByRole('link', { name: 'Dashboard' }).className
        ).toContain('active');
    });

    it('should highlight Customers on the customer details route', () => {
        renderAdminNavbar('/admin/customer-details');

        expect(
            screen.getByRole('link', { name: 'Customers' }).className
        ).toContain('active');
    });

    it('should navigate to Orders when clicked', () => {
        renderAdminNavbar();

        fireEvent.click(screen.getByRole('link', { name: 'Orders' }));

        expect(
            screen.getByText('Current path: /admin/orders')
        ).toBeTruthy();
    });

    it('should open logout confirmation modal', () => {
        renderAdminNavbar();

        fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

        expect(
            screen.getByRole('heading', { name: 'Confirm Logout' })
        ).toBeTruthy();
    });

    it('should close logout modal when Cancel is clicked', () => {
        renderAdminNavbar();

        fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(
            screen.queryByRole('heading', { name: 'Confirm Logout' })
        ).toBeNull();
    });

    it('should call logout API and navigate to admin login after success', async () => {
        renderAdminNavbar();

        fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
        fireEvent.click(
            screen.getByRole('button', { name: 'Confirm Logout' })
        );

        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:5000/api/auth/admin/logout',
                {
                    method: 'POST',
                    credentials: 'include',
                }
            );

            expect(
                screen.getByText('Current path: /admin/login')
            ).toBeTruthy();
        });
    });

    it('should handle logout API failure without navigating', async () => {
        const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        fetch.mockResolvedValue({
            ok: false,
            json: async () => ({}),
        });

        renderAdminNavbar();

        fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
        fireEvent.click(
            screen.getByRole('button', { name: 'Confirm Logout' })
        );

        await waitFor(() => {
            expect(consoleSpy).toHaveBeenCalled();
        });

        expect(
            screen.getByText('Current path: /admin/dashboard')
        ).toBeTruthy();

        expect(
            screen.getByRole('heading', { name: 'Confirm Logout' })
        ).toBeTruthy();
    });
});

