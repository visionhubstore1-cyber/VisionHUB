
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Footer from '../components/Footer.jsx';

describe('Footer', () => {
    it('should display VisionHUB brand and description', () => {
        render(
            <MemoryRouter>
                <Footer />
            </MemoryRouter>
        );

        expect(screen.getByRole('heading', { name: 'VisionHUB' })).toBeTruthy();

        expect(
            screen.getByText(/Discover your perfect vision/)
        ).toBeTruthy();
    });

    it('should display all Quick Links', () => {
        render(
            <MemoryRouter>
                <Footer />
            </MemoryRouter>
        );

        const links = [
            { name: 'Home', path: '/home' },
            { name: 'Products', path: '/products' },
            { name: 'Wishlist', path: '/wishlist' },
            { name: 'Cart', path: '/cart' },
        ];

        links.forEach(({ name, path }) => {
            const link = screen.getByRole('link', { name });
            expect(link.getAttribute('href')).toBe(path);
        });
    });

    it('should display all Customer Support links', () => {
        render(
            <MemoryRouter>
                <Footer />
            </MemoryRouter>
        );

        const links = [
            { name: 'My Account', path: '/profile' },
            { name: 'My Orders', path: '/profile/my-orders' },
            { name: 'My Addresses', path: '/address' },
        ];

        links.forEach(({ name, path }) => {
            const link = screen.getByRole('link', { name });
            expect(link.getAttribute('href')).toBe(path);
        });
    });

    it('should display contact information', () => {
        render(
            <MemoryRouter>
                <Footer />
            </MemoryRouter>
        );

        expect(screen.getByText('Contact Us')).toBeTruthy();
        expect(
            screen.getByText('Email: visionhubstore1@gmail.com')
        ).toBeTruthy();
        expect(screen.getByText('India')).toBeTruthy();
    });

    it('should display the current year in copyright text', () => {
        render(
            <MemoryRouter>
                <Footer />
            </MemoryRouter>
        );

        const currentYear = new Date().getFullYear();

        expect(
            screen.getByText(
                `© ${currentYear} VisionHUB. All rights reserved.`
            )
        ).toBeTruthy();
    });
});

