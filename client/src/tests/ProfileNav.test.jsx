
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import ProfileNav from '../components/profileNav.jsx';

const LocationDisplay = () => {
    const location = useLocation();
    return <p>Current path: {location.pathname}</p>;
};

const renderProfileNav = (props = {}) => {
    const defaultProps = {
        user: {
            name: 'Shibi Suresh',
            email: 'shibi@example.com',
            phone: '9876543210',
        },
        activeItem: 'Personal Information',
        onLogout: vi.fn(),
    };

    return render(
        <MemoryRouter initialEntries={['/profile']}>
            <Routes>
                <Route
                    path="*"
                    element={
                        <>
                            <ProfileNav {...defaultProps} {...props} />
                            <LocationDisplay />
                        </>
                    }
                />
            </Routes>
        </MemoryRouter>
    );
};

describe('ProfileNav', () => {
    it('should display user details', () => {
        renderProfileNav();

        expect(screen.getByText('Shibi Suresh')).toBeTruthy();
        expect(screen.getByText('shibi@example.com')).toBeTruthy();
        expect(screen.getByText('9876543210')).toBeTruthy();
    });

    it('should display fallback details when user information is missing', () => {
        renderProfileNav({ user: null });

        expect(screen.getByText('User Name')).toBeTruthy();
        expect(screen.getByText('Email address')).toBeTruthy();
        expect(screen.getByText('Phone number')).toBeTruthy();
        expect(screen.getByText('U')).toBeTruthy();
    });

    it('should display profile image when available', () => {
        renderProfileNav({
            user: {
                name: 'Shibi Suresh',
                profileImage: '/uploads/profile.webp',
            },
        });

        expect(screen.getByRole('img', { name: 'Profile' })).toBeTruthy();
        expect(
            screen.getByRole('img', { name: 'Profile' }).getAttribute('src')
        ).toBe('/uploads/profile.webp');
    });

    it('should display uppercase initial when profile image is unavailable', () => {
        renderProfileNav({
            user: { name: 'shibi suresh' },
        });

        expect(screen.getByText('S')).toBeTruthy();
    });

    it('should render all profile menu items', () => {
        renderProfileNav();

        expect(screen.getByRole('button', { name: /Personal Information/ })).toBeTruthy();
        expect(screen.getByRole('button', { name: /My Orders/ })).toBeTruthy();
        expect(screen.getByRole('button', { name: /My Wallet/ })).toBeTruthy();
    });

    it('should highlight the active menu item', () => {
        renderProfileNav({ activeItem: 'My Orders' });

        const ordersButton = screen.getByRole('button', { name: /My Orders/ });

        expect(ordersButton.className).toContain('active');
    });

    it('should navigate to My Orders', () => {
        renderProfileNav();

        fireEvent.click(screen.getByRole('button', { name: /My Orders/ }));

        expect(screen.getByText('Current path: /profile/my-orders')).toBeTruthy();
    });

    it('should navigate to My Wallet', () => {
        renderProfileNav();

        fireEvent.click(screen.getByRole('button', { name: /My Wallet/ }));

        expect(screen.getByText('Current path: /profile/my-wallet')).toBeTruthy();
    });

    it('should open logout confirmation modal', () => {
        renderProfileNav();

        fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));

        expect(screen.getByRole('heading', { name: 'Confirm Logout' })).toBeTruthy();
    });

    it('should close logout modal when Cancel is clicked', () => {
        renderProfileNav();

        fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(screen.queryByRole('heading', { name: 'Confirm Logout' })).toBeNull();
    });

    it('should call onLogout when logout is confirmed', () => {
        const onLogout = vi.fn();

        renderProfileNav({ onLogout });

        fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));
        fireEvent.click(screen.getByRole('button', { name: 'Confirm Logout' }));

        expect(onLogout).toHaveBeenCalledTimes(1);
    });
});

