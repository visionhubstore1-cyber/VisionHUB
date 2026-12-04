
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../Context/authContext';
import { CartProvider } from '../Context/cartContext';
import cartContext from '../Context/cartContext';
import { useContext, useState } from 'react';

const TestComponent = () => {
    const cart = useContext(cartContext);
    const [result, setResult] = useState('');

    const handleAdd = async () => {
        const response = await cart.addToWishlist('product123');
        setResult(response.message || 'Success');
    };

    const handleRemove = async () => {
        const response = await cart.removeFromWishlist('product123');
        setResult(response.message || 'Success');
    };

    return (
        <div>
            <p>Cart Count: {cart.cartCount}</p>
            <p>Wishlist Count: {cart.wishlistCount}</p>
            <p>Wishlist Products: {cart.wishlistProducts.length}</p>
            <p>Product In Wishlist: {String(cart.isInWishlist('product123'))}</p>
            <p>Missing Product In Wishlist: {String(cart.isInWishlist('product789'))}</p>
            <p>Action Result: {result}</p>

            <button onClick={handleAdd}>Add Wishlist</button>
            <button onClick={handleRemove}>Remove Wishlist</button>
        </div>
    );
};

const renderCartContext = () => {
    return render(
        <MemoryRouter initialEntries={['/']}>
            <AuthProvider>
                <CartProvider>
                    <TestComponent />
                </CartProvider>
            </AuthProvider>
        </MemoryRouter>
    );
};

describe('CartContext Unit Testing', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn().mockImplementation((url) => {
            if (url.includes('/api/auth/me')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        user: { _id: 'user123', role: 'user' }
                    })
                });
            }

            if (url.includes('/api/cart')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ totalItems: 3 })
                });
            }

            if (url.includes('/api/wishlist')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        wishlist: {
                            products: [
                                { _id: 'product123' },
                                { _id: 'product456' }
                            ]
                        }
                    })
                });
            }

            return Promise.resolve({
                ok: true,
                json: async () => ({ message: 'Success' })
            });
        }));
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should fetch cart count for a logged-in user', async () => {
        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Cart Count: 3')).toBeTruthy();
        });
    });

    it('should fetch wishlist products for a logged-in user', async () => {
        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Wishlist Count: 2')).toBeTruthy();
            expect(screen.getByText('Wishlist Products: 2')).toBeTruthy();
        });
    });

    it('should identify a product already in wishlist', async () => {
        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Product In Wishlist: true')).toBeTruthy();
        });
    });

    it('should identify a product not in wishlist', async () => {
        renderCartContext();

        await waitFor(() => {
            expect(
                screen.getByText('Wishlist Count: 2')
            ).toBeTruthy();
        });

        expect(
            screen.getByText('Missing Product In Wishlist: false')
        ).toBeTruthy();
    });

    it('should call add wishlist API with product ID', async () => {
        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Wishlist Count: 2')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Add Wishlist'));

        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:5000/api/wishlist/add',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify({ productId: 'product123' })
                })
            );
        });
    });

    it('should call remove wishlist API with product ID', async () => {
        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Wishlist Count: 2')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Remove Wishlist'));

        await waitFor(() => {
            expect(fetch).toHaveBeenCalledWith(
                'http://localhost:5000/api/wishlist/remove',
                expect.objectContaining({
                    method: 'DELETE',
                    body: JSON.stringify({ productId: 'product123' })
                })
            );
        });
    });

    it('should return API error response when adding wishlist fails', async () => {
        fetch.mockImplementation((url) => {
            if (url.includes('/api/auth/me')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        user: { _id: 'user123', role: 'user' }
                    })
                });
            }

            if (url.includes('/api/cart')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ totalItems: 0 })
                });
            }

            if (url.includes('/api/wishlist')) {
                return Promise.resolve({
                    ok: false,
                    json: async () => ({ message: 'Unable to add product' })
                });
            }
        });

        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Wishlist Count: 0')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Add Wishlist'));

        await waitFor(() => {
            expect(screen.getByText('Action Result: Unable to add product')).toBeTruthy();
        });
    });

    it('should return an error message when wishlist API has a network error', async () => {
        fetch.mockImplementation((url) => {
            if (url.includes('/api/auth/me')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        user: { _id: 'user123', role: 'user' }
                    })
                });
            }

            if (url.includes('/api/cart')) {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({ totalItems: 3 })
                });
            }

            if (url.endsWith('/api/wishlist/add')) {
                return Promise.reject(new Error('Network error'));
            }

            if (url === 'http://localhost:5000/api/wishlist') {
                return Promise.resolve({
                    ok: true,
                    json: async () => ({
                        wishlist: {
                            products: [
                                { _id: 'product123' },
                                { _id: 'product456' }
                            ]
                        }
                    })
                });
            }
        });

        renderCartContext();

        await waitFor(() => {
            expect(screen.getByText('Cart Count: 0')).toBeTruthy();
        });

        fireEvent.click(screen.getByText('Add Wishlist'));

        await waitFor(() => {
            expect(screen.getByText('Action Result: Something went wrong')).toBeTruthy();
        });
    });
});
