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

    const primary: { id: Page; label: string }[] = [
        { id: "dashboard", label: "Dashboard" },
        { id: "marketplace", label: "Marketplace" },
        { id: "matching", label: "Matching" },
        { id: "sessions", label: "Sessions" },
        { id: "chat", label: "Chat" },
        { id: "notifications", label: `Alerts${unread ? ` (${unread})` : ""}` }
    ];

    const more: { id: Page; label: string }[] = [
        { id: "profile", label: "Profile" },
        { id: "progress", label: "Progress" },
        { id: "certificates", label: "Certificates" },
        { id: "reviews", label: "Reviews" },
        { id: "wallet", label: "Wallet" },
        { id: "community", label: "Community" },
        { id: "leaderboard", label: "Leaderboard" }
    ];

    if (role === "admin") {
        more.push({ id: "admin", label: "Admin" });
    }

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

    return (
        <div style={{ minHeight: "100vh" }}>
            <nav className="sx-nav">
                <h2 style={{ margin: 0 }}>SkillXchange</h2>
                <div className="sx-row" style={{ justifyContent: "flex-end", flex: 1 }}>
                    {primary.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setPage(item.id)}
                            aria-current={page === item.id}
                        >
                            {item.label}
                        </button>
                    ))}
                    <select
                        aria-label="More pages"
                        value={more.some((item) => item.id === page) ? page : ""}
                        onChange={(e) => {
                            if (e.target.value) setPage(e.target.value as Page);
                        }}
                    >
                        <option value="">More</option>
                        {more.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                    <button type="button" onClick={logout}>
                        Logout
                    </button>
                </div>
            </nav>
            {userName && (
                <div
                    style={{
                        padding: "15px 30px",
                        borderBottom: "1px solid var(--border)"
                    }}
                >
                    Welcome, <strong>{userName}</strong> — Learn by Teaching, Teach by Learning.
                </div>
            )}
            {renderPage()}
        </div>
    );
}

export default Home;
