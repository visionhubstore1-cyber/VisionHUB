
import { useEffect } from "react";
import "./Notification.css";

function Notification({ notification, setNotification }) {
    useEffect(() => {
        if (!notification) return;

        const timer = setTimeout(() => {
            setNotification(null);
        }, 3000);

        return () => clearTimeout(timer);
    }, [notification, setNotification]);

    if (!notification) return null;

    const icons = {
        success: "✓",
        error: "!",
        info: "i"
    };

    return (
        <div
            className={`app-notification ${notification.type}`}
            role={notification.type === "error" ? "alert" : "status"}
        >
            <span className="notification-icon">
                {icons[notification.type] || icons.info}
            </span>

            <p>{notification.message}</p>

            <button
                type="button"
                onClick={() => setNotification(null)}
                aria-label="Close notification"
            >
                ×
            </button>
        </div>
    );
}

export default Notification;

