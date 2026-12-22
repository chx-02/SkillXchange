import { useEffect, useState } from "react";
import { apiGet, goTo } from "./api";

interface User {
    name: string;
    email: string;
    bio: string;
    photo: string;
    skillsOffered: string[];
    skillsWanted: string[];
    skillCredits: number;
    badges: string[];
    verified: boolean;
    trustScore: number;
    reputationScore: number;
    completedSessions: number;
    averageRating: number;
    wishlist: { _id: string; title: string }[];
}

interface Recs {
    people: { _id: string; name: string; skillsOffered: string[] }[];
    skills: { _id: string; title: string }[];
    learningPath: string[];
    goal: string;
}

function Dashboard() {
    const [user, setUser] = useState<User | null>(null);
    const [recs, setRecs] = useState<Recs | null>(null);
    const [message, setMessage] = useState("");

    useEffect(() => {
        const load = async () => {
            const profile = await apiGet("/api/user/profile", true);
            if (!profile.ok) {
                setMessage(profile.data.message || "Please login first.");
                return;
            }
            setUser(profile.data);
            const rec = await apiGet("/api/recommendations", true);
            if (rec.ok && rec.data) {
                setRecs({
                    people: rec.data.people || [],
                    skills: rec.data.skills || [],
                    learningPath: rec.data.learningPath || [],
                    goal: rec.data.goal || "learning"
                });
            }
        };
        load();
    }, []);

    if (message) return <div className="sx-page"><h2>{message}</h2></div>;
    if (!user) return <div className="sx-page"><h2>Loading...</h2></div>;

    return (
        <div className="sx-page">
            <h1>Dashboard</h1>
            <div className="sx-card">
                {user.photo && (
                    <img
                        src={user.photo}
                        alt={`${user.name} profile`}
                        style={{ width: 72, height: 72, borderRadius: "50%" }}
                    />
                )}
                <h2>
                    Welcome, {user.name} {user.verified ? "✓ verified" : ""}
                </h2>
                <p>{user.email}</p>
                <p>{user.bio || "No bio added yet."}</p>
                <p>
                    Credits: <strong>{user.skillCredits}</strong> · Sessions:{" "}
                    {user.completedSessions} · Rating: {user.averageRating || "—"}
                </p>
                <p>
                    Trust {user.trustScore} · Reputation {user.reputationScore}
                </p>
            </div>
            <div className="sx-row">
                <div className="sx-card" style={{ flex: 1 }}>
                    <h3>Skills I can teach</h3>
                    {user.skillsOffered?.length ? (
                        <ul>
                            {user.skillsOffered.map((skill) => (
                                <li key={skill}>{skill}</li>
                            ))}
                        </ul>
                    ) : (
                        <p>No skills added yet.</p>
                    )}
                </div>
                <div className="sx-card" style={{ flex: 1 }}>
                    <h3>Skills I want to learn</h3>
                    {user.skillsWanted?.length ? (
                        <ul>
                            {user.skillsWanted.map((skill) => (
                                <li key={skill}>{skill}</li>
                            ))}
                        </ul>
                    ) : (
                        <p>No skills added yet.</p>
                    )}
                </div>
            </div>
            <div className="sx-card">
                <h3>Badges</h3>
                {user.badges?.length ? (
                    user.badges.join(" · ")
                ) : (
                    <p>Teach or learn to earn badges.</p>
                )}
            </div>
            <div className="sx-card">
                <h3>Wishlist</h3>
                {user.wishlist?.length ? (
                    user.wishlist.map((item) => (
                        <p key={item._id}>
                            <button
                                type="button"
                                onClick={() => {
                                    localStorage.setItem("selectedSkill", item._id);
                                    goTo("sessions");
                                }}
                            >
                                {item.title}
                            </button>
                        </p>
                    ))
                ) : (
                    <p>Save skills from the marketplace.</p>
                )}
            </div>
            {recs && (
                <div className="sx-card">
                    <h3>Recommended for you ({recs.goal} path)</h3>
                    <p>People: {recs.people?.map((person) => person.name).join(", ") || "none yet"}</p>
                    <p>Skills: {recs.skills?.map((skill) => skill.title).join(", ") || "none yet"}</p>
                    <p>Path: {(recs.learningPath || []).join(" → ") || "none yet"}</p>
                    <div className="sx-row">
                        <button type="button" className="sx-primary" onClick={() => goTo("matching")}>
                            See matches
                        </button>
                        <button type="button" onClick={() => goTo("marketplace")}>
                            Browse marketplace
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Dashboard;
