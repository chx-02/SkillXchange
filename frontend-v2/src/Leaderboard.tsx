import { useEffect, useState } from "react";
import { apiGet } from "./api";

type Named = { _id: { name?: string } | string; sessions?: number; avg?: number; n?: number };
type CreditUser = { _id: string; name: string; skillCredits: number; badges: string[] };

function Leaderboard() {
    const [data, setData] = useState<{
        topMentors: Named[];
        topLearners: Named[];
        highestCredits: CreditUser[];
        highestRating: Named[];
    } | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        apiGet("/api/leaderboard").then(({ ok, data: payload }) => {
            if (ok && payload) setData(payload);
            else setError(payload?.message || "Could not load the leaderboard.");
        });
    }, []);

    const nameOf = (row: Named) =>
        typeof row._id === "object" ? row._id?.name || "Unknown" : String(row._id);

    if (error) {
        return (
            <div className="sx-page">
                <h1>Leaderboard</h1>
                <p>{error}</p>
            </div>
        );
    }

    if (!data) return <div className="sx-page"><h1>Leaderboard</h1><p>Loading...</p></div>;

    return (
        <div className="sx-page">
            <h1>Leaderboard</h1>
            <div className="sx-grid">
                <div className="sx-card">
                    <h3>Top mentors</h3>
                    {(data.topMentors || []).map((row, index) => (
                        <p key={index}>
                            {index + 1}. {nameOf(row)} — {row.sessions} sessions
                        </p>
                    ))}
                    {!data.topMentors?.length && <p className="sx-muted">No completed sessions yet.</p>}
                </div>
                <div className="sx-card">
                    <h3>Top learners</h3>
                    {(data.topLearners || []).map((row, index) => (
                        <p key={index}>
                            {index + 1}. {nameOf(row)} — {row.sessions} sessions
                        </p>
                    ))}
                    {!data.topLearners?.length && <p className="sx-muted">No completed sessions yet.</p>}
                </div>
                <div className="sx-card">
                    <h3>Highest credits</h3>
                    {(data.highestCredits || []).map((user, index) => (
                        <p key={user._id}>
                            {index + 1}. {user.name} — {user.skillCredits}
                            {user.badges?.length ? ` · ${user.badges.join(", ")}` : ""}
                        </p>
                    ))}
                    {!data.highestCredits?.length && <p className="sx-muted">No credit balances yet.</p>}
                </div>
                <div className="sx-card">
                    <h3>Highest ratings</h3>
                    {(data.highestRating || []).map((row, index) => (
                        <p key={index}>
                            {index + 1}. {nameOf(row)} — {Number(row.avg || 0).toFixed(1)} ({row.n})
                        </p>
                    ))}
                    {!data.highestRating?.length && <p className="sx-muted">No reviews yet.</p>}
                </div>
            </div>
        </div>
    );
}

export default Leaderboard;
