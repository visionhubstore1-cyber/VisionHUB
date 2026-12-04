
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import LogoutConfirmation from '../components/LogoutConfirmation.jsx';

describe('LogoutConfirmation', () => {
it('should render logout confirmation message', () => {
    render(
        <LogoutConfirmation
            onCancel={vi.fn()}
            onConfirm={vi.fn()}
        />
    );

    expect(
        screen.getByRole('heading', { name: 'Confirm Logout' })
    ).toBeTruthy();

    expect(
        screen.getByText('Are you sure you want to log out of your account?')
    ).toBeTruthy();
});
    it('should render Cancel and Confirm Logout buttons', () => {
        render(
            <LogoutConfirmation
                onCancel={vi.fn()}
                onConfirm={vi.fn()}
            />
        );

        expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Confirm Logout' })).toBeTruthy();
    });

    it('should call onCancel when Cancel button is clicked', () => {
        const onCancel = vi.fn();

        render(
            <LogoutConfirmation
                onCancel={onCancel}
                onConfirm={vi.fn()}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('should call onConfirm when Confirm Logout button is clicked', () => {
        const onConfirm = vi.fn();

        render(
            <LogoutConfirmation
                onCancel={vi.fn()}
                onConfirm={onConfirm}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Confirm Logout' }));

        expect(onConfirm).toHaveBeenCalledTimes(1);
    });
});

