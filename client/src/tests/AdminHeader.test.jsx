
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import AdminHeader from '../components/AdminHeader.jsx';

const LocationDisplay = () => {
    const location = useLocation();
    return <p>Current path: {location.pathname}</p>;
};

const renderAdminHeader = () => {
    return render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
            <Routes>
                <Route
                    path="*"
                    element={
                        <>
                            <AdminHeader />
                            <LocationDisplay />
                        </>
                    }
                />
            </Routes>
        </MemoryRouter>
    );
};

describe('AdminHeader', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    admin: {
                        name: 'Admin User',
                        email: 'admin@example.com',
                    },
                }),
            })
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should display system operational status', () => {
        renderAdminHeader();

        expect(screen.getByText('All Systems Operational')).toBeTruthy();
    });

    it('should fetch and display admin profile details', async () => {
        renderAdminHeader();

        expect(
            await screen.findByText('Admin User')
        ).toBeTruthy();

        expect(screen.getByText('admin@example.com')).toBeTruthy();

        expect(fetch).toHaveBeenCalledWith(
            'http://localhost:5000/api/admin/profile',
            { credentials: 'include' }
        );
    });

    it('should display admin profile image when available', async () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                admin: {
                    name: 'Admin User',
                    email: 'admin@example.com',
                    profileImage: '/uploads/admin.webp',
                },
            }),
        });

        renderAdminHeader();

        const image = await screen.findByRole('img', { name: 'Admin' });

        expect(image.getAttribute('src')).toBe('/uploads/admin.webp');
    });

    it('should display uppercase initial when profile image is unavailable', async () => {
        renderAdminHeader();

        expect(await screen.findByText('A')).toBeTruthy();
    });

    it('should display fallback details when the API request fails', async () => {
        fetch.mockResolvedValue({
            ok: false,
            json: async () => ({}),
        });

        renderAdminHeader();

        await waitFor(() => {
            expect(screen.getByText('Admin')).toBeTruthy();
            expect(screen.getByText('Loading...')).toBeTruthy();
        });
    });

    it('should handle network errors without crashing', async () => {
        const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
        fetch.mockRejectedValue(new Error('Network error'));

        renderAdminHeader();

        await waitFor(() => {
            expect(consoleSpy).toHaveBeenCalled();
        });

        expect(screen.getByText('Admin')).toBeTruthy();
        expect(screen.getByText('Loading...')).toBeTruthy();
    });

    it('should navigate to admin profile when profile section is clicked', async () => {
        renderAdminHeader();

        await screen.findByText('Admin User');

        fireEvent.click(screen.getByText('Admin User'));

        expect(
            screen.getByText('Current path: /admin/profile')
        ).toBeTruthy();
    });
});
