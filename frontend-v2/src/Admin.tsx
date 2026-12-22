import { useEffect, useState } from "react";
import { apiGet, apiSend } from "./api";

type User = {
    _id: string;
    name: string;
    email: string;
    skillCredits: number;
    role: string;
    verified?: boolean;
    suspended?: boolean;
};

type Skill = {
    _id: string;
    title: string;
    category: string;
    level: string;
    mentor: { name: string };
};

type Stats = {
    users: number;
    skills: number;
    sessionsToday: number;
    creditsExchanged: number;
    openReports: number;
    popularSkills: { _id: string; count: number }[];
    topMentors: { _id: { name?: string }; sessions: number }[];
};

type Analytics = {
    skillsByCategory: { _id: string; count: number }[];
    monthlyUsers: { _id: string; count: number }[];
    completionRate: number;
    creditsEarned: number;
    mostLearned: { _id: string; count: number }[];
};

type Category = { _id: string; name: string };
type Report = {
    _id: string;
    reason: string;
    details: string;
    status: string;
    reporter: { name: string };
    reportedUser: { name: string };
};

type AdminReview = {
    _id: string;
    rating: number;
    comment: string;
    reviewer?: { name: string };
    reviewee?: { name: string };
};

function Admin() {
    const [tab, setTab] = useState<
        "overview" | "users" | "skills" | "reports" | "reviews" | "categories"
    >("overview");
    const [users, setUsers] = useState<User[]>([]);
    const [skills, setSkills] = useState<Skill[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [analytics, setAnalytics] = useState<Analytics | null>(null);
    const [reports, setReports] = useState<Report[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [newCategory, setNewCategory] = useState("");
    const [reviews, setReviews] = useState<AdminReview[]>([]);
    const [message, setMessage] = useState("");

    const load = async () => {
        const [usersRes, skillsRes, statsRes, analyticsRes, reportsRes, catsRes, reviewsRes] =
            await Promise.all([
                apiGet("/api/admin/users", true),
                apiGet("/api/admin/skills", true),
                apiGet("/api/admin/stats", true),
                apiGet("/api/admin/analytics", true),
                apiGet("/api/admin/reports", true),
                apiGet("/api/admin/categories", true),
                apiGet("/api/admin/reviews", true)
            ]);

        if (!usersRes.ok) {
            setMessage(usersRes.data.message || "Admin access required");
            return;
        }
        if (Array.isArray(usersRes.data)) setUsers(usersRes.data);
        if (Array.isArray(skillsRes.data)) setSkills(skillsRes.data);
        if (statsRes.ok) setStats(statsRes.data);
        if (analyticsRes.ok) setAnalytics(analyticsRes.data);
        if (reportsRes.ok && Array.isArray(reportsRes.data)) setReports(reportsRes.data);
        if (catsRes.ok && Array.isArray(catsRes.data)) setCategories(catsRes.data);
        if (reviewsRes.ok && Array.isArray(reviewsRes.data)) setReviews(reviewsRes.data);
    };

    useEffect(() => {
        load();
    }, []);

    if (message && !users.length) {
        return (
            <div className="sx-page">
                <h1>Admin dashboard</h1>
                <p>{message}</p>
            </div>
        );
    }

    return (
        <div className="sx-page">
            <h1>Admin dashboard</h1>
            <div className="sx-tabs">
                {(["overview", "users", "skills", "reports", "reviews", "categories"] as const).map((item) => (
                    <button
                        key={item}
                        type="button"
                        aria-current={tab === item}
                        onClick={() => setTab(item)}
                    >
                        {item}
                    </button>
                ))}
            </div>
            {message && <p>{message}</p>}

            {tab === "overview" && stats && (
                <>
                    <div className="sx-grid">
                        <div className="sx-card">
                            <h2>{stats.users}</h2>
                            <p>Users</p>
                        </div>
                        <div className="sx-card">
                            <h2>{stats.skills}</h2>
                            <p>Skills</p>
                        </div>
                        <div className="sx-card">
                            <h2>{stats.sessionsToday}</h2>
                            <p>Sessions today</p>
                        </div>
                        <div className="sx-card">
                            <h2>{stats.creditsExchanged}</h2>
                            <p>Credits exchanged</p>
                        </div>
                        <div className="sx-card">
                            <h2>{stats.openReports}</h2>
                            <p>Open reports</p>
                        </div>
                        {analytics && (
                            <div className="sx-card">
                                <h2>{analytics.completionRate}%</h2>
                                <p>Completion rate</p>
                            </div>
                        )}
                    </div>
                    <div className="sx-card">
                        <h3>Popular skills</h3>
                        {stats.popularSkills?.map((item) => (
                            <p key={item._id}>
                                {item._id} ({item.count})
                            </p>
                        ))}
                    </div>
                    {analytics && (
                        <div className="sx-card">
                            <h3>Skills by category</h3>
                            {(analytics.skillsByCategory || []).map((item) => (
                                <p key={item._id}>
                                    {item._id}: {item.count}
                                </p>
                            ))}
                            <h3>Monthly signups</h3>
                            {(analytics.monthlyUsers || []).map((item) => (
                                <p key={item._id}>
                                    {item._id}: {item.count}
                                </p>
                            ))}
                        </div>
                    )}
                </>
            )}

            {tab === "users" &&
                users.map((user) => (
                    <div key={user._id} className="sx-card">
                        <strong>{user.name}</strong>
                        <p>{user.email}</p>
                        <p>
                            Credits {user.skillCredits} · {user.role}
                            {user.verified ? " · verified" : ""}
                            {user.suspended ? " · suspended" : ""}
                        </p>
                        <div className="sx-row">
                            <button
                                type="button"
                                onClick={async () => {
                                    const { data } = await apiSend(
                                        `/api/admin/users/${user._id}/verify`,
                                        "PATCH"
                                    );
                                    setMessage(data.message);
                                    load();
                                }}
                            >
                                Verify
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    const { data } = await apiSend(
                                        `/api/admin/users/${user._id}/suspend`,
                                        "PATCH"
                                    );
                                    setMessage(data.message);
                                    load();
                                }}
                            >
                                {user.suspended ? "Unsuspend" : "Suspend"}
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    if (!window.confirm(`Remove ${user.name}?`)) return;
                                    const { data } = await apiSend(
                                        `/api/admin/users/${user._id}`,
                                        "DELETE"
                                    );
                                    setMessage(data.message);
                                    load();
                                }}
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                ))}

            {tab === "skills" &&
                skills.map((skill) => (
                    <div key={skill._id} className="sx-card">
                        <h3>{skill.title}</h3>
                        <p>
                            {skill.category} · {skill.level} · {skill.mentor?.name}
                        </p>
                    </div>
                ))}

            {tab === "reports" &&
                (reports.length ? (
                    reports.map((report) => (
                        <div key={report._id} className="sx-card">
                            <p>
                                <strong>{report.reason}</strong> · {report.status}
                            </p>
                            <p>
                                {report.reporter?.name} reported {report.reportedUser?.name}
                            </p>
                            <p>{report.details}</p>
                            <div className="sx-row">
                                {["warn", "suspend", "remove", "dismiss"].map((action) => (
                                    <button
                                        key={action}
                                        type="button"
                                        onClick={async () => {
                                            await apiSend(`/api/admin/reports/${report._id}`, "PATCH", {
                                                action
                                            });
                                            load();
                                        }}
                                    >
                                        {action}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))
                ) : (
                    <p>No reports.</p>
                ))}

            {tab === "reviews" &&
                (reviews.length ? (
                    reviews.map((review) => (
                        <div key={review._id} className="sx-card">
                            <p>
                                <strong>{review.rating}/5</strong> · {review.reviewer?.name} →{" "}
                                {review.reviewee?.name}
                            </p>
                            <p>{review.comment || "No comment"}</p>
                        </div>
                    ))
                ) : (
                    <p>No reviews yet.</p>
                ))}

            {tab === "categories" && (
                <>
                    <div className="sx-card">
                        <h3>Add category</h3>
                        <div className="sx-row">
                            <input
                                value={newCategory}
                                aria-label="New category"
                                onChange={(e) => setNewCategory(e.target.value)}
                                style={{ flex: 1, padding: 10 }}
                            />
                            <button
                                type="button"
                                className="sx-primary"
                                onClick={async () => {
                                    const { ok, data } = await apiSend("/api/admin/categories", "POST", {
                                        name: newCategory
                                    });
                                    setMessage(ok ? "Category added" : data.message);
                                    setNewCategory("");
                                    load();
                                }}
                            >
                                Add
                            </button>
                        </div>
                    </div>
                    {categories.map((category) => (
                        <div key={category._id} className="sx-card sx-row">
                            <strong style={{ flex: 1 }}>{category.name}</strong>
                            <button
                                type="button"
                                onClick={async () => {
                                    const name = window.prompt("Rename category", category.name);
                                    if (!name) return;
                                    await apiSend(`/api/admin/categories/${category._id}`, "PATCH", {
                                        name
                                    });
                                    load();
                                }}
                            >
                                Rename
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    await apiSend(`/api/admin/categories/${category._id}`, "DELETE");
                                    load();
                                }}
                            >
                                Delete
                            </button>
                        </div>
                    ))}
                </>
            )}
        </div>
    );
}

export default Admin;
