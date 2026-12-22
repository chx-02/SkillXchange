import { useCallback, useEffect, useState } from "react";
import Dashboard from "./Dashboard";
import EditProfile from "./EditProfile";
import Marketplace from "./Marketplace";
import Matching from "./Matching";
import Sessions from "./Sessions";
import Reviews from "./Reviews";
import Wallet from "./Wallet";
import Admin from "./Admin";
import Notifications from "./Notifications";
import Chat from "./Chat";
import Progress from "./Progress";
import Certificates from "./Certificates";
import Community from "./Community";
import Leaderboard from "./Leaderboard";
import { apiGet, clearAuth } from "./api";

export type Page =
    | "dashboard"
    | "profile"
    | "marketplace"
    | "matching"
    | "sessions"
    | "reviews"
    | "wallet"
    | "admin"
    | "notifications"
    | "chat"
    | "certificates"
    | "progress"
    | "community"
    | "leaderboard";

const pages: Page[] = [
    "dashboard",
    "profile",
    "marketplace",
    "matching",
    "sessions",
    "reviews",
    "wallet",
    "admin",
    "notifications",
    "chat",
    "certificates",
    "progress",
    "community",
    "leaderboard"
];

function readPage(): Page {
    const saved = sessionStorage.getItem("sx-page");
    return pages.includes(saved as Page) ? (saved as Page) : "dashboard";
}

function Home() {
    const [page, setPage] = useState<Page>(readPage);
    const [userName, setUserName] = useState("");
    const [role, setRole] = useState(localStorage.getItem("userRole") || "user");
    const [unread, setUnread] = useState(0);

    const fetchUser = useCallback(async () => {
        const { ok, data } = await apiGet("/api/user/profile", true);
        if (!ok || !data?.name) return;
        setUserName(data.name);
        setRole(data.role || "user");
        localStorage.setItem("userId", data._id);
        localStorage.setItem("userName", data.name);
        localStorage.setItem("userRole", data.role || "user");
    }, []);

    const fetchUnread = useCallback(async () => {
        const { ok, data } = await apiGet("/api/notifications", true);
        if (ok && Array.isArray(data)) {
            setUnread(data.filter((item: { read: boolean }) => !item.read).length);
        }
    }, []);

    useEffect(() => {
        fetchUser();
        fetchUnread();
        const onNav = (event: Event) => {
            const next = (event as CustomEvent).detail as Page;
            if (next) setPage(next);
        };
        window.addEventListener("sx-navigate", onNav);
        window.addEventListener("sx-unread", fetchUnread);
        return () => {
            window.removeEventListener("sx-navigate", onNav);
            window.removeEventListener("sx-unread", fetchUnread);
        };
    }, [fetchUser, fetchUnread]);

    useEffect(() => {
        sessionStorage.setItem("sx-page", page);
    }, [page]);

    const logout = () => {
        clearAuth(true);
    };

    const [menuOpen, setMenuOpen] = useState(false);

    const go = (id: Page) => {
        setPage(id);
        setMenuOpen(false);
        window.scrollTo({ top: 0 });
    };

    const groups: { label: string; items: { id: Page; label: string }[] }[] = [
        {
            label: "Main",
            items: [
                { id: "dashboard", label: "Dashboard" },
                { id: "marketplace", label: "Marketplace" },
                { id: "matching", label: "Matching" },
                { id: "sessions", label: "Sessions" },
                { id: "chat", label: "Chat" },
                { id: "notifications", label: "Alerts" }
            ]
        },
        {
            label: "Growth",
            items: [
                { id: "progress", label: "Progress" },
                { id: "certificates", label: "Certificates" },
                { id: "reviews", label: "Reviews" },
                { id: "community", label: "Community" },
                { id: "leaderboard", label: "Leaderboard" }
            ]
        },
        {
            label: "Account",
            items: [
                { id: "profile", label: "Profile" },
                { id: "wallet", label: "Wallet" },
                ...(role === "admin" ? [{ id: "admin" as Page, label: "Admin" }] : [])
            ]
        }
    ];

    const renderPage = () => {
        switch (page) {
            case "dashboard":
                return <Dashboard />;
            case "profile":
                return <EditProfile />;
            case "marketplace":
                return <Marketplace />;
            case "matching":
                return <Matching />;
            case "sessions":
                return <Sessions />;
            case "reviews":
                return <Reviews />;
            case "wallet":
                return <Wallet />;
            case "admin":
                return role === "admin" ? <Admin /> : <Dashboard />;
            case "notifications":
                return <Notifications />;
            case "chat":
                return <Chat />;
            case "progress":
                return <Progress />;
            case "certificates":
                return <Certificates />;
            case "community":
                return <Community />;
            case "leaderboard":
                return <Leaderboard />;
            default:
                return <Dashboard />;
        }
    };

    const [dark, setDark] = useState(
        document.documentElement.dataset.theme === "dark"
    );
    const toggleTheme = () => {
        window.dispatchEvent(new Event("sx-theme"));
        setDark((value) => !value);
    };

    return (
        <div className="shell">
            <div
                className={`scrim${menuOpen ? " open" : ""}`}
                onClick={() => setMenuOpen(false)}
            />
            <aside className={`sidebar${menuOpen ? " open" : ""}`}>
                <div className="brand">
                    <span className="brand-mark">S</span>
                    SkillXchange
                </div>
                <nav aria-label="Main navigation">
                    {groups.map((group) => (
                        <div key={group.label}>
                            <div className="nav-label">{group.label}</div>
                            {group.items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    className="nav-item"
                                    onClick={() => go(item.id)}
                                    aria-current={page === item.id}
                                >
                                    <Icon name={item.id} />
                                    {item.label}
                                    {item.id === "notifications" && unread > 0 && (
                                        <span className="nav-badge">{unread}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    ))}
                </nav>
                <div className="sidebar-foot">
                    <div className="user-chip">
                        <span className="avatar">
                            {(userName || "?").charAt(0).toUpperCase()}
                        </span>
                        <span>
                            <strong>{userName || "Loading…"}</strong>
                            <small>{role === "admin" ? "Administrator" : "Member"}</small>
                        </span>
                    </div>
                    <div className="tool-row">
                        <button type="button" onClick={toggleTheme}>
                            {dark ? "Light" : "Dark"}
                        </button>
                        <button type="button" onClick={logout}>
                            Log out
                        </button>
                    </div>
                </div>
            </aside>
            <div className="main">
                <header className="topbar">
                    <button
                        type="button"
                        aria-label="Open menu"
                        onClick={() => setMenuOpen(true)}
                    >
                        ☰
                    </button>
                    <div className="brand">
                        <span className="brand-mark">S</span>
                        SkillXchange
                    </div>
                </header>
                {renderPage()}
            </div>
        </div>
    );
}

const ICONS: Record<string, string> = {
    dashboard: "M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-6H3v6zM13 3v6h8V3h-8z",
    marketplace: "M4 7l1-4h14l1 4M4 7v13h16V7M4 7h16M9 12h6",
    matching: "M16 11a4 4 0 100-8 4 4 0 000 8zM8 13a4 4 0 100-8 4 4 0 000 8zM2 21v-1a5 5 0 015-5h2M22 21v-1a5 5 0 00-5-5h-2",
    sessions: "M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
    chat: "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
    notifications: "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0",
    progress: "M3 17l6-6 4 4 8-8M15 7h6v6",
    certificates: "M12 15a6 6 0 100-12 6 6 0 000 12zM8.2 13.9L7 22l5-3 5 3-1.2-8.1",
    reviews: "M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z",
    community: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
    leaderboard: "M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3",
    profile: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
    wallet: "M3 7a2 2 0 012-2h14v4M3 7v10a2 2 0 002 2h16V9H5a2 2 0 01-2-2zM17 14h.01",
    admin: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
};

function Icon({ name }: { name: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={ICONS[name] || ICONS.dashboard} />
        </svg>
    );
}

export default Home;
