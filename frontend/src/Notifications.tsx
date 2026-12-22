import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, refreshUnread } from "./api";

type Notification = {
    _id: string;
    message: string;
    type: string;
    read: boolean;
    createdAt: string;
};

function Notifications() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchNotifications = useCallback(async () => {
        const { ok, data } = await apiGet("/api/notifications", true);
        if (ok && Array.isArray(data)) setNotifications(data);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const markAsRead = async (id: string) => {
        await apiSend(`/api/notifications/${id}/read`, "PATCH");
        setNotifications((previous) =>
            previous.map((item) => (item._id === id ? { ...item, read: true } : item))
        );
        refreshUnread();
    };

    const markAll = async () => {
        const unread = notifications.filter((item) => !item.read);
        await Promise.all(
            unread.map((item) => apiSend(`/api/notifications/${item._id}/read`, "PATCH"))
        );
        setNotifications((previous) => previous.map((item) => ({ ...item, read: true })));
        refreshUnread();
    };

    const unreadCount = notifications.filter((item) => !item.read).length;

    return (
        <div className="sx-page">
            <h1>Notifications</h1>
            <div className="sx-row">
                <p>
                    Unread: <strong>{unreadCount}</strong>
                </p>
                {unreadCount > 0 && (
                    <button type="button" onClick={markAll}>
                        Mark all as read
                    </button>
                )}
            </div>
            {loading && <p>Loading notifications...</p>}
            {!loading && notifications.length === 0 && (
                <div className="sx-card">
                    <h3>No notifications</h3>
                    <p>Session, review, and credit updates will show up here.</p>
                </div>
            )}
            {notifications.map((notification) => (
                <div key={notification._id} className="sx-card">
                    <p>
                        <strong>{(notification.type || "general").toUpperCase()}</strong>
                    </p>
                    <p>{notification.message}</p>
                    <p className="sx-muted">{new Date(notification.createdAt).toLocaleString()}</p>
                    {!notification.read && (
                        <button type="button" onClick={() => markAsRead(notification._id)}>
                            Mark as read
                        </button>
                    )}
                </div>
            ))}
        </div>
    );
}

export default Notifications;
