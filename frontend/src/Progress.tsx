import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, goTo } from "./api";

type ProgressItem = {
    _id: string;
    completedHours: number;
    totalHours: number;
    certificateIssued: boolean;
    skill: { _id?: string; title: string; category: string; level: string };
};

type Skill = { _id: string; title: string };

function Progress() {
    const [progress, setProgress] = useState<ProgressItem[]>([]);
    const [skills, setSkills] = useState<Skill[]>([]);
    const [skillId, setSkillId] = useState("");
    const [message, setMessage] = useState("");

    const fetchProgress = useCallback(async () => {
        const { ok, data } = await apiGet("/api/progress", true);
        if (!ok) {
            setMessage(data.message || "Failed to load progress");
            return;
        }
        if (!Array.isArray(data)) {
            setMessage(data.message || "Failed to load progress");
            return;
        }
        setProgress(data);
    }, []);

    useEffect(() => {
        fetchProgress();
        apiGet("/api/skills").then(({ ok, data }) => {
            if (ok && Array.isArray(data)) setSkills(data);
        });
    }, [fetchProgress]);

    const createProgress = async () => {
        if (!skillId) {
            setMessage("Choose a skill to track.");
            return;
        }
        const { ok, data } = await apiSend("/api/progress", "POST", { skill: skillId });
        setMessage(ok ? "Progress tracking created!" : data.message);
        if (ok) fetchProgress();
    };

    return (
        <div className="sx-page">
            <h1>Learning progress</h1>
            <p className="sx-muted">Track hours toward a 20-hour certificate. Hours are added automatically when a session is completed.</p>
            <div className="sx-card">
                <h2>Track a skill</h2>
                <div className="sx-row">
                    <select
                        aria-label="Skill to track"
                        value={skillId}
                        onChange={(e) => setSkillId(e.target.value)}
                    >
                        <option value="">Select a skill</option>
                        {skills.map((skill) => (
                            <option key={skill._id} value={skill._id}>
                                {skill.title}
                            </option>
                        ))}
                    </select>
                    <button type="button" className="sx-primary" onClick={createProgress}>
                        Start tracking
                    </button>
                </div>
                {message && <p>{message}</p>}
            </div>

            {progress.length === 0 ? (
                <div className="sx-card">
                    <h3>No progress tracked yet</h3>
                    <p>Book a session or start tracking a skill above.</p>
                </div>
            ) : (
                progress.map((item) => {
                    const percentage = Math.min(
                        100,
                        Math.round((item.completedHours / item.totalHours) * 100) || 0
                    );
                    return (
                        <div key={item._id} className="sx-card">
                            <h2>{item.skill?.title || "Skill"}</h2>
                            <p>
                                {item.skill?.category} · {item.skill?.level}
                            </p>
                            <p>
                                Completed: {item.completedHours} / {item.totalHours} hours
                            </p>
                            <div
                                style={{
                                    width: "100%",
                                    height: 12,
                                    background: "var(--accent-soft)",
                                    borderRadius: 8
                                }}
                            >
                                <div className="bar" style={{ width: `${percentage}%` }} />
                            </div>
                            <p>Progress: {percentage}%</p>
                            {item.certificateIssued ? (
                                <p>
                                    Certificate earned.{" "}
                                    <button type="button" onClick={() => goTo("certificates")}>
                                        View certificate
                                    </button>
                                </p>
                            ) : (
                                <p className="sx-muted">Certificate after 20 verified hours.</p>
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
}

export default Progress;
