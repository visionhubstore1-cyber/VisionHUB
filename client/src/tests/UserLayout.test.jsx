
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import UserLayout from '../components/UserLayout.jsx';

describe('UserLayout', () => {
    it('should render the child route inside Outlet', () => {
        render(
            <MemoryRouter initialEntries={['/profile']}>
                <Routes>
                    <Route element={<UserLayout />}>
                        <Route
                            path="/profile"
                            element={<h1>Profile Page</h1>}
                        />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(
            screen.getByRole('heading', { name: 'Profile Page' })
        ).toBeTruthy();
    });

    it('should render the Footer', () => {
        render(
            <MemoryRouter initialEntries={['/profile']}>
                <Routes>
                    <Route element={<UserLayout />}>
                        <Route
                            path="/profile"
                            element={<h1>Profile Page</h1>}
                        />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        expect(document.querySelector('.user-layout')).toBeTruthy();
        expect(document.querySelector('.user-layout footer')).toBeTruthy();
    });

    it('should render Outlet content and Footer inside the layout', () => {
        render(
            <MemoryRouter initialEntries={['/profile']}>
                <Routes>
                    <Route element={<UserLayout />}>
                        <Route
                            path="/profile"
                            element={<p>Profile Content</p>}
                        />
                    </Route>
                </Routes>
            </MemoryRouter>
        );

        const layout = document.querySelector('.user-layout');
        const main = layout.querySelector('main');
        const footer = layout.querySelector('footer');

        expect(main).toBeTruthy();
        expect(main.textContent).toContain('Profile Content');
        expect(footer).toBeTruthy();
        expect(main.nextElementSibling).toBe(footer);
    });
});
