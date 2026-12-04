
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import Notification from '../components/Notification.jsx';

afterEach(() => {
    vi.useRealTimers();
});

describe('Notification', () => {
    it('should render nothing when notification is null', () => {
        render(
            <Notification
                notification={null}
                setNotification={vi.fn()}
            />
        );

        expect(screen.queryByRole('status')).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('should render success notification with correct message and icon', () => {
        render(
            <Notification
                notification={{ type: 'success', message: 'Saved successfully' }}
                setNotification={vi.fn()}
            />
        );

        expect(screen.getByRole('status')).toBeTruthy();
        expect(screen.getByText('Saved successfully')).toBeTruthy();
        expect(screen.getByText('✓')).toBeTruthy();
    });

    it('should render error notification with alert role', () => {
        render(
            <Notification
                notification={{ type: 'error', message: 'Something went wrong' }}
                setNotification={vi.fn()}
            />
        );

        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByText('Something went wrong')).toBeTruthy();
        expect(screen.getByText('!')).toBeTruthy();
    });

    it('should render info notification with status role', () => {
        render(
            <Notification
                notification={{ type: 'info', message: 'Information message' }}
                setNotification={vi.fn()}
            />
        );

        expect(screen.getByRole('status')).toBeTruthy();
        expect(screen.getByText('i')).toBeTruthy();
    });

    it('should use info icon for an unknown notification type', () => {
        render(
            <Notification
                notification={{ type: 'warning', message: 'Warning message' }}
                setNotification={vi.fn()}
            />
        );

        expect(screen.getByText('i')).toBeTruthy();
    });

    it('should close notification when close button is clicked', () => {
        const setNotification = vi.fn();

        render(
            <Notification
                notification={{ type: 'success', message: 'Saved successfully' }}
                setNotification={setNotification}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Close notification' }));

        expect(setNotification).toHaveBeenCalledTimes(1);
        expect(setNotification).toHaveBeenCalledWith(null);
    });

    it('should automatically close notification after 3 seconds', () => {
        vi.useFakeTimers();

        const setNotification = vi.fn();

        render(
            <Notification
                notification={{ type: 'success', message: 'Saved successfully' }}
                setNotification={setNotification}
            />
        );

        act(() => {
            vi.advanceTimersByTime(3000);
        });

        expect(setNotification).toHaveBeenCalledWith(null);
    });

    it('should keep notification visible before 3 seconds', () => {
        vi.useFakeTimers();

        const setNotification = vi.fn();

        render(
            <Notification
                notification={{ type: 'success', message: 'Saved successfully' }}
                setNotification={setNotification}
            />
        );

        act(() => {
            vi.advanceTimersByTime(2999);
        });

        expect(setNotification).not.toHaveBeenCalled();
        expect(screen.getByText('Saved successfully')).toBeTruthy();
    });

    it('should clear the old timer when notification changes', () => {
        vi.useFakeTimers();

        const setNotification = vi.fn();

        const { rerender } = render(
            <Notification
                notification={{ type: 'success', message: 'First notification' }}
                setNotification={setNotification}
            />
        );

        act(() => {
            vi.advanceTimersByTime(2000);
        });

        rerender(
            <Notification
                notification={{ type: 'error', message: 'Second notification' }}
                setNotification={setNotification}
            />
        );

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(setNotification).not.toHaveBeenCalled();
        expect(screen.getByText('Second notification')).toBeTruthy();

        act(() => {
            vi.advanceTimersByTime(2000);
        });

        expect(setNotification).toHaveBeenCalledTimes(1);
        expect(setNotification).toHaveBeenCalledWith(null);
    });

    it('should clear the timer when notification becomes null', () => {
        vi.useFakeTimers();

        const setNotification = vi.fn();

        const { rerender } = render(
            <Notification
                notification={{ type: 'success', message: 'Saved successfully' }}
                setNotification={setNotification}
            />
        );

        rerender(
            <Notification
                notification={null}
                setNotification={setNotification}
            />
        );

        act(() => {
            vi.advanceTimersByTime(3000);
        });

        expect(setNotification).not.toHaveBeenCalled();
    });

    it('should clear the timer when component unmounts', () => {
        vi.useFakeTimers();

        const setNotification = vi.fn();

        const { unmount } = render(
            <Notification
                notification={{ type: 'success', message: 'Saved successfully' }}
                setNotification={setNotification}
            />
        );

        unmount();

        act(() => {
            vi.advanceTimersByTime(3000);
        });

        expect(setNotification).not.toHaveBeenCalled();
    });
});
