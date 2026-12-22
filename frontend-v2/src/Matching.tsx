import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, goTo, idOf, toIso } from "./api";

type Match = {
    skillId: string;
    skill: string;
    description: string;
    category: string;
    level: string;
    creditsPerHour: number;
    fairPriceSuggestion: number;
    matchScore: number;
    reputationScore: number;
    mentor?: {
        _id: string;
        name: string;
        verified?: boolean;
        availability?: string;
    };
};

type Mutual = {
    _id: string;
    name: string;
    skillsOffered: string[];
    skillsWanted: string[];
};

type PathStep = {
    skill: string;
    listing: {
        skillId: string;
        title: string;
        creditsPerHour: number;
        mentor: { name?: string };
    } | null;
};

const REPORT_REASONS = [
    "Spam",
    "Fake Mentor",
    "Inappropriate Content",
    "Missed Session",
    "Abuse"
];

function Matching() {
    const [matches, setMatches] = useState<Match[]>([]);
    const [mutual, setMutual] = useState<Mutual[]>([]);
    const [goal, setGoal] = useState("Web Developer");
    const [path, setPath] = useState<PathStep[]>([]);
    const [times, setTimes] = useState<Record<string, string>>({});
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [reportTarget, setReportTarget] = useState("");
    const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
    const [reportDetails, setReportDetails] = useState("");

    const load = useCallback(async () => {
        const [matchRes, mutualRes, pathRes] = await Promise.all([
            apiGet("/api/matching", true),
            apiGet("/api/matching/mutual", true),
            apiGet("/api/matching/learning-path?goal=Web%20Developer", true)
        ]);
        if (matchRes.ok && Array.isArray(matchRes.data)) setMatches(matchRes.data);
        else setMessage(matchRes.data.message || "Failed to find matches");
        if (mutualRes.ok && Array.isArray(mutualRes.data)) setMutual(mutualRes.data);
        if (pathRes.ok) setPath(pathRes.data.path || []);
        setLoading(false);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const loadPath = async (nextGoal: string) => {
        setGoal(nextGoal);
        const { ok, data } = await apiGet(
            `/api/matching/learning-path?goal=${encodeURIComponent(nextGoal)}`,
            true
        );
        if (ok) setPath(data.path || []);
    };

    const requestSession = async (match: Match) => {
        const scheduledAt = times[match.skillId];
        if (!scheduledAt) {
            setMessage("Pick a date and time first.");
            return;
        }
        const mentorId = idOf(match.mentor);
        if (!mentorId) {
            setMessage("This match has no mentor.");
            return;
        }
        const { ok, data } = await apiSend("/api/sessions", "POST", {
            mentor: mentorId,
            skill: match.skillId,
            scheduledAt: toIso(scheduledAt),
            duration: 1
        });
        setMessage(ok ? "Session request sent." : data.message);
        if (ok) goTo("sessions");
    };

    const submitReport = async () => {
        if (!reportTarget) return;
        const { ok, data } = await apiSend("/api/reports", "POST", {
            reportedUser: reportTarget,
            reason: reportReason,
            details: reportDetails
        });
        setMessage(ok ? "Report submitted." : data.message);
        if (ok) {
            setReportTarget("");
            setReportDetails("");
        }
    };

    return (
        <div className="sx-page">
            <h1>Find your matches</h1>
            <p className="sx-muted">Mentors who teach skills you want to learn, plus swap partners and a learning path.</p>
            {loading && <p>Finding matches...</p>}
            {message && <p>{message}</p>}

            {!loading && matches.length === 0 && (
                <div className="sx-card">
                    <h3>No skill matches yet</h3>
                    <p>Add skills you want to learn in your profile.</p>
                </div>
            )}

            {matches.map((match) => (
                <div key={match.skillId} className="sx-card">
                    <h2>{match.skill}</h2>
                    <p>
                        Mentor: <strong>{match.mentor?.name || "Unknown"}</strong>
                        {match.mentor?.verified ? " · verified" : ""} · reputation {match.reputationScore}
                    </p>
                    <p>
                        {match.category} · {match.level} · {match.creditsPerHour} credit/hour · suggested{" "}
                        {match.fairPriceSuggestion}
                    </p>
                    <p>{match.description}</p>
                    <p>
                        Match score: <strong>{match.matchScore}%</strong>
                    </p>
                    <div className="sx-row">
                        <input
                            type="datetime-local"
                            aria-label={`Time for ${match.skill}`}
                            value={times[match.skillId] || ""}
                            onChange={(e) =>
                                setTimes((prev) => ({ ...prev, [match.skillId]: e.target.value }))
                            }
                            style={{ padding: 10 }}
                        />
                        <button type="button" className="sx-primary" onClick={() => requestSession(match)}>
                            Request session
                        </button>
                        <button type="button" onClick={() => setReportTarget(idOf(match.mentor))}>
                            Report
                        </button>
                    </div>
                </div>
            ))}

            {reportTarget && (
                <div className="sx-card">
                    <h3>Report this mentor</h3>
                    <div className="sx-row">
                        <select
                            aria-label="Report reason"
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                        >
                            {REPORT_REASONS.map((reason) => (
                                <option key={reason}>{reason}</option>
                            ))}
                        </select>
                        <input
                            aria-label="Report details"
                            placeholder="Details (optional)"
                            value={reportDetails}
                            onChange={(e) => setReportDetails(e.target.value)}
                            style={{ flex: 1, padding: 10 }}
                        />
                        <button type="button" className="sx-primary" onClick={submitReport}>
                            Submit report
                        </button>
                        <button type="button" onClick={() => setReportTarget("")}>
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <h2>Mutual skill swaps</h2>
            {mutual.length === 0 ? (
                <p className="sx-muted">No two-way matches yet. Offer a skill someone else wants.</p>
            ) : (
                mutual.map((person) => (
                    <div key={person._id} className="sx-card">
                        <h3>{person.name}</h3>
                        <p>Teaches: {(person.skillsOffered || []).join(", ") || "—"}</p>
                        <p>Wants: {(person.skillsWanted || []).join(", ") || "—"}</p>
                        <button type="button" onClick={() => goTo("marketplace")}>
                            Find their listings
                        </button>
                    </div>
                ))
            )}

            <div className="sx-card">
                <h2>Learning path</h2>
                <select aria-label="Career goal" value={goal} onChange={(e) => loadPath(e.target.value)}>
                    <option>Web Developer</option>
                    <option>Data Analyst</option>
                    <option>AI Engineer</option>
                    <option>Designer</option>
                </select>
                {path.map((step) => (
                    <p key={step.skill}>
                        <strong>{step.skill}</strong>
                        {step.listing
                            ? ` — ${step.listing.title} with ${step.listing.mentor?.name} (${step.listing.creditsPerHour} cr/hr)`
                            : " — no listing yet"}
                        {step.listing && (
                            <button
                                type="button"
                                style={{ marginLeft: 8 }}
                                onClick={() => {
                                    localStorage.setItem("selectedSkill", String(step.listing!.skillId));
                                    goTo("sessions");
                                }}
                            >
                                Book
                            </button>
                        )}
                    </p>
                ))}
            </div>
        </div>
    );
}

export default Matching;
