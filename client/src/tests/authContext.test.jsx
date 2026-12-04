
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from 'vitest';

import {
    render,
    screen,
    waitFor,
    fireEvent
} from '@testing-library/react';

import { useContext, useState } from 'react';
import { MemoryRouter, useNavigate } from 'react-router';

import { AuthProvider } from '../Context/authContext';
import authContext from '../Context/authContext';

let mockFetch;

const TestComponent = () => {
    const { user, loading, logoutUser, refreshUser } = useContext(authContext);
    const [logoutResult, setLogoutResult] = useState('');

    const handleLogout = async () => {
        const result = await logoutUser();
        setLogoutResult(String(result));
    };

    return (
        <div>
            <p>User: {user?.name || 'No User'}</p>
            <p>Role: {user?.role || 'No Role'}</p>
            <p>Loading: {String(loading)}</p>
            <p>Logout Result: {logoutResult}</p>

            <button onClick={handleLogout}>Logout</button>
            <button onClick={refreshUser}>Refresh User</button>
        </div>
    );
};

const NavigationTestComponent = () => {
    const { user, loading } = useContext(authContext);
    const navigate = useNavigate();

    return (
        <div>
            <p>User: {user?.name || 'No User'}</p>
            <p>Loading: {String(loading)}</p>

            <button onClick={() => navigate('/admin/dashboard')}>
                Navigate Admin
            </button>
        </div>
    );
};

const renderAuthContext = (path = '/') => {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        </MemoryRouter>
    );
};

const renderNavigationTest = () => {
    return render(
        <MemoryRouter initialEntries={['/']}>
            <AuthProvider>
                <NavigationTestComponent />
            </AuthProvider>
        </MemoryRouter>
    );
};

describe('AuthContext Unit Testing', () => {
    beforeEach(() => {
        mockFetch = vi.fn();
        vi.stubGlobal('fetch', mockFetch);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should fetch current user details successfully', async () => {
        mockFetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                user: {
                    _id: 'user123',
                    name: 'Test User',
                    role: 'user'
                }
            })
        });

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: Test User')).toBeTruthy();
            expect(screen.getByText('Role: user')).toBeTruthy();
            expect(screen.getByText('Loading: false')).toBeTruthy();
        });
    });

    it('should set user to null when authentication fails', async () => {
        mockFetch.mockResolvedValue({ ok: false });

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: No User')).toBeTruthy();
            expect(screen.getByText('Loading: false')).toBeTruthy();
        });
    });

    it('should handle network error while fetching user details', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
        mockFetch.mockRejectedValue(new Error('Network error'));

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: No User')).toBeTruthy();
            expect(screen.getByText('Loading: false')).toBeTruthy();
        });
    });

    it('should clear user details after successful logout', async () => {
        mockFetch.mockImplementation((url) => {
            if (url.includes('/api/auth/me')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        user: {
                            _id: 'user123',
                            name: 'Test User',
                            role: 'user'
                        }
                    })
                });
            }

            if (url.includes('/api/auth/logout')) {
                return Promise.resolve({ ok: true });
            }
        });

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Logout'));

        await waitFor(() => {
            expect(screen.getByText('User: No User')).toBeTruthy();
            expect(screen.getByText('Logout Result: true')).toBeTruthy();
        });
    });

    it('should return false when logout API fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});

        mockFetch.mockImplementation((url) => {
            if (url.includes('/api/auth/me')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        user: {
                            _id: 'user123',
                            name: 'Test User',
                            role: 'user'
                        }
                    })
                });
            }

            if (url.includes('/api/auth/logout')) {
                return Promise.resolve({ ok: false });
            }
        });

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Logout'));

        await waitFor(() => {
            expect(screen.getByText('Logout Result: false')).toBeTruthy();
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });
    });

    it('should skip user authentication fetch on admin routes', async () => {
        renderAuthContext('/admin/login');

        await waitFor(() => {
            expect(screen.getByText('User: No User')).toBeTruthy();
            expect(screen.getByText('Loading: false')).toBeTruthy();
        });

        expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should refresh current user details when refreshUser is called', async () => {
        mockFetch
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    user: {
                        _id: 'user123',
                        name: 'Test User',
                        role: 'user'
                    }
                })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    user: {
                        _id: 'user123',
                        name: 'Updated User',
                        role: 'user'
                    }
                })
            });

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Refresh User'));

        await waitFor(() => {
            expect(screen.getByText('User: Updated User')).toBeTruthy();
            expect(screen.getByText('Loading: false')).toBeTruthy();
        });

        expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should return false and retain user when logout has a network error', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});

        mockFetch.mockImplementation((url) => {
            if (url.includes('/api/auth/me')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        user: {
                            _id: 'user123',
                            name: 'Test User',
                            role: 'user'
                        }
                    })
                });
            }

            if (url.includes('/api/auth/logout')) {
                return Promise.reject(new Error('Network error'));
            }
        });

        renderAuthContext();

        await waitFor(() => {
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Logout'));

        await waitFor(() => {
            expect(screen.getByText('Logout Result: false')).toBeTruthy();
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });
    });

    it('should clear user details when navigating to an admin route', async () => {
        mockFetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                user: {
                    _id: 'user123',
                    name: 'Test User',
                    role: 'user'
                }
            })
        });

        renderNavigationTest();

        await waitFor(() => {
            expect(screen.getByText('User: Test User')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Navigate Admin'));

        await waitFor(() => {
            expect(screen.getByText('User: No User')).toBeTruthy();
            expect(screen.getByText('Loading: false')).toBeTruthy();
        });

        expect(mockFetch).toHaveBeenCalledTimes(1);
    });
});
