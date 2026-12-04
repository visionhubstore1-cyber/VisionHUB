
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router';
import authContext from '../Context/authContext.jsx';
import AdminGuestRoute from '../components/AdminGuestRoute.jsx';
import AdminProtectedRoute from '../components/AdminProtectedRoute.jsx';
import GuestRoute from '../components/GuestRoute.jsx';
import UserProtectedRoute from '../components/UserProtectedRoute.jsx';

const LocationDisplay = () => {
    const location = useLocation();

    return <p>Redirected from: {location.state?.from?.pathname}</p>;
};

beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('AdminGuestRoute', () => {
    it('should redirect logged-in admin to dashboard', async () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ admin: { _id: 'admin123' } }),
        });

        render(
            <MemoryRouter initialEntries={['/admin/login']}>
                <Routes>
                    <Route element={<AdminGuestRoute />}>
                        <Route path="/admin/login" element={<p>Admin Login</p>} />
                    </Route>
                    <Route path="/admin/dashboard" element={<p>Admin Dashboard</p>} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Admin Dashboard')).toBeTruthy();
    });

    it('should allow guest to access admin login', async () => {
        fetch.mockResolvedValue({ ok: false });

        render(
            <MemoryRouter initialEntries={['/admin/login']}>
                <Routes>
                    <Route element={<AdminGuestRoute />}>
                        <Route path="/admin/login" element={<p>Admin Login</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Admin Login')).toBeTruthy();
    });

    it('should allow access when admin check has a network error', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
        fetch.mockRejectedValue(new Error('Network error'));

        render(
            <MemoryRouter initialEntries={['/admin/login']}>
                <Routes>
                    <Route element={<AdminGuestRoute />}>
                        <Route path="/admin/login" element={<p>Admin Login</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Admin Login')).toBeTruthy();
    });

    it('should show nothing while checking admin session', () => {
        fetch.mockReturnValue(new Promise(() => {}));

        render(
            <MemoryRouter initialEntries={['/admin/login']}>
                <Routes>
                    <Route element={<AdminGuestRoute />}>
                        <Route path="/admin/login" element={<p>Admin Login</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(screen.queryByText('Admin Login')).toBeNull();
    });
});

describe('AdminProtectedRoute', () => {
    it('should allow valid admin to access dashboard', async () => {
        fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ admin: { _id: 'admin123' } }),
        });

        render(
            <MemoryRouter initialEntries={['/admin/dashboard']}>
                <Routes>
                    <Route element={<AdminProtectedRoute />}>
                        <Route path="/admin/dashboard" element={<p>Admin Dashboard</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Admin Dashboard')).toBeTruthy();
    });

    it('should redirect when admin authentication fails', async () => {
        fetch.mockResolvedValue({ ok: false });

        render(
            <MemoryRouter initialEntries={['/admin/dashboard']}>
                <Routes>
                    <Route element={<AdminProtectedRoute />}>
                        <Route path="/admin/dashboard" element={<p>Admin Dashboard</p>} />
                    </Route>
                    <Route path="/access-denied" element={<p>Access Denied</p>} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Access Denied')).toBeTruthy();
    });

    it('should redirect when admin check has a network error', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
        fetch.mockRejectedValue(new Error('Network error'));

        render(
            <MemoryRouter initialEntries={['/admin/dashboard']}>
                <Routes>
                    <Route element={<AdminProtectedRoute />}>
                        <Route path="/admin/dashboard" element={<p>Admin Dashboard</p>} />
                    </Route>
                    <Route path="/access-denied" element={<p>Access Denied</p>} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText('Access Denied')).toBeTruthy();
    });

    it('should show nothing while checking admin authentication', () => {
        fetch.mockReturnValue(new Promise(() => {}));

        render(
            <MemoryRouter initialEntries={['/admin/dashboard']}>
                <Routes>
                    <Route element={<AdminProtectedRoute />}>
                        <Route path="/admin/dashboard" element={<p>Admin Dashboard</p>} />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(screen.queryByText('Admin Dashboard')).toBeNull();
    });
});

describe('GuestRoute', () => {
    it('should redirect logged-in user to home', () => {
        render(
            <MemoryRouter initialEntries={['/login']}>
                <authContext.Provider value={{ user: { _id: 'user123' }, loading: false }}>
                    <Routes>
                        <Route element={<GuestRoute />}>
                            <Route path="/login" element={<p>Login Page</p>} />
                        </Route>
                        <Route path="/home" element={<p>Home Page</p>} />
                    </Routes>
                </authContext.Provider>
            </MemoryRouter>
        );

        expect(screen.getByText('Home Page')).toBeTruthy();
    });

    it('should allow guest to access login page', () => {
        render(
            <MemoryRouter initialEntries={['/login']}>
                <authContext.Provider value={{ user: null, loading: false }}>
                    <Routes>
                        <Route element={<GuestRoute />}>
                            <Route path="/login" element={<p>Login Page</p>} />
                        </Route>
                    </Routes>
                </authContext.Provider>
            </MemoryRouter>
        );

        expect(screen.getByText('Login Page')).toBeTruthy();
    });

    it('should show nothing while authentication is loading', () => {
        render(
            <MemoryRouter initialEntries={['/login']}>
                <authContext.Provider value={{ user: null, loading: true }}>
                    <Routes>
                        <Route element={<GuestRoute />}>
                            <Route path="/login" element={<p>Login Page</p>} />
                        </Route>
                    </Routes>
                </authContext.Provider>
            </MemoryRouter>
        );

        expect(screen.queryByText('Login Page')).toBeNull();
    });
});

describe('UserProtectedRoute', () => {
    it('should allow logged-in user to access protected page', () => {
        render(
            <MemoryRouter initialEntries={['/profile']}>
                <authContext.Provider value={{ user: { _id: 'user123' }, loading: false }}>
                    <Routes>
                        <Route element={<UserProtectedRoute />}>
                            <Route path="/profile" element={<p>Profile Page</p>} />
                        </Route>
                    </Routes>
                </authContext.Provider>
            </MemoryRouter>
        );

        expect(screen.getByText('Profile Page')).toBeTruthy();
    });

    it('should redirect guest to login page', async () => {
        render(
            <MemoryRouter initialEntries={['/profile']}>
                <authContext.Provider value={{ user: null, loading: false }}>
                    <Routes>
                        <Route element={<UserProtectedRoute />}>
                            <Route path="/profile" element={<p>Profile Page</p>} />
                        </Route>
                        <Route path="/login" element={<LocationDisplay />} />
                    </Routes>
                </authContext.Provider>
            </MemoryRouter>
        );

        await waitFor(() => {
            expect(screen.getByText('Redirected from: /profile')).toBeTruthy();
        });
    });

    it('should show nothing while authentication is loading', () => {
        render(
            <MemoryRouter initialEntries={['/profile']}>
                <authContext.Provider value={{ user: null, loading: true }}>
                    <Routes>
                        <Route element={<UserProtectedRoute />}>
                            <Route path="/profile" element={<p>Profile Page</p>} />
                        </Route>
                    </Routes>
                </authContext.Provider>
            </MemoryRouter>
        );

        expect(screen.queryByText('Profile Page')).toBeNull();
    });
});
