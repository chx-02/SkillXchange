import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, currentUserId, downloadCalendar, goTo, idOf, toIso } from "./api";

type Skill = {
    _id: string;
    title: string;
    creditsPerHour: number;
    mentor: { _id: string; name: string };
};

type Session = {
    _id: string;
    scheduledAt: string;
    duration: number;
    credits: number;
    status: string;
    meetingLink?: string;
    learnerConfirmed?: boolean;
    mentorConfirmed?: boolean;
    notes?: { title: string; url: string }[];
    skill: { title: string };
    mentor: { _id: string; name: string };
    learner: { _id: string; name: string };
};

function Sessions() {
    const [skills, setSkills] = useState<Skill[]>([]);
    const [sessions, setSessions] = useState<Session[]>([]);
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedSkill, setSelectedSkill] = useState(
        localStorage.getItem("selectedSkill") || ""
    );
    const [scheduledAt, setScheduledAt] = useState("");
    const [duration, setDuration] = useState(1);
    const [reschedule, setReschedule] = useState<Record<string, string>>({});
    const [noteTitle, setNoteTitle] = useState<Record<string, string>>({});
    const [noteUrl, setNoteUrl] = useState<Record<string, string>>({});
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const me = currentUserId();

    const fetchSkills = useCallback(async () => {
        const { ok, data } = await apiGet("/api/skills");
        if (ok && Array.isArray(data)) setSkills(data);
    }, []);

    const fetchSessions = useCallback(async (status = "all") => {
        const query = status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
        const { ok, data } = await apiGet(`/api/sessions/my${query}`, true);
        if (ok && Array.isArray(data)) setSessions(data);
    }, []);

    useEffect(() => {
        fetchSkills();
        fetchSessions();
    }, [fetchSkills, fetchSessions]);

    const bookSession = async () => {
        if (!selectedSkill || !scheduledAt) {
            setMessage("Please select a skill and time.");
            return;
        }
        const skill = skills.find((item) => item._id === selectedSkill);
        const mentorId = idOf(skill?.mentor);
        if (!mentorId) {
            setMessage("This skill has no mentor attached.");
            return;
        }
        if (mentorId === me) {
            setMessage("You cannot book your own listing.");
            return;
        }
        if (!skill) {
            setMessage("Please select a skill and time.");
            return;
        }
        setLoading(true);
        const { ok, data } = await apiSend("/api/sessions", "POST", {
            mentor: mentorId,
            skill: skill._id,
            scheduledAt: toIso(scheduledAt),
            duration
        });
        setMessage(ok ? "Session request sent." : data.message || "Booking failed");
        if (ok) {
            localStorage.removeItem("selectedSkill");
            setSelectedSkill("");
            setScheduledAt("");
            setDuration(1);
            fetchSessions(statusFilter);
        }
        setLoading(false);
    };

    const act = async (id: string, action: string, body?: unknown) => {
        const payload =
            body && typeof body === "object" && "scheduledAt" in (body as object)
                ? { ...(body as { scheduledAt?: string }), scheduledAt: toIso((body as { scheduledAt?: string }).scheduledAt || "") }
                : body;
        const { ok, data } = await apiSend(`/api/sessions/${id}/${action}`, "PATCH", payload);
        setMessage(data.message || (ok ? "Updated" : "Action failed"));
        fetchSessions(statusFilter);
    };

    const addNote = async (id: string) => {
        if (!noteTitle[id]?.trim() || !noteUrl[id]?.trim()) {
            setMessage("Add a title and a link for the resource.");
            return;
        }
        await act(id, "notes", {
            title: noteTitle[id],
            url: noteUrl[id]
        });
    };

    const sendReminders = async () => {
        const { ok, data } = await apiSend("/api/sessions/reminders", "POST");
        setMessage(ok ? `Reminders sent: ${data.sent}` : data.message);
    };

    return (
        <div className="sx-page">
            <h1>Learning sessions</h1>
            <div className="sx-card">
                <h2>Book a session</h2>
                <label>Choose skill</label>
                <select
                    className="sx-input"
                    aria-label="Choose skill"
                    value={selectedSkill}
                    onChange={(e) => setSelectedSkill(e.target.value)}
                >
                    <option value="">Select a skill</option>
                    {skills
                        .filter((skill) => idOf(skill.mentor) !== me)
                        .map((skill) => (
                        <option key={skill._id} value={skill._id}>
                            {skill.title} — {skill.creditsPerHour} credit/hour
                        </option>
                    ))}
                </select>
                {selectedSkill && (
                    <p>
                        Mentor:{" "}
                        <strong>
                            {skills.find((skill) => skill._id === selectedSkill)?.mentor?.name || "Unknown"}
                        </strong>
                    </p>
                )}
                <label>Date and time</label>
                <input
                    className="sx-input"
                    type="datetime-local"
                    aria-label="Session date and time"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                />
                <label>Duration (hours)</label>
                <input
                    type="number"
                    min="1"
                    max="5"
                    aria-label="Duration"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    style={{ padding: 10, margin: "8px 0 16px" }}
                />
                <button type="button" className="sx-primary" onClick={bookSession} disabled={loading}>
                    {loading ? "Booking..." : "Book session"}
                </button>
                {message && <p>{message}</p>}
            </div>

            <div className="sx-row" style={{ marginTop: 28 }}>
                <h2 style={{ margin: 0, flex: 1 }}>My sessions</h2>
                <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        fetchSessions(e.target.value);
                    }}
                >
                    <option value="all">All</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                </select>
                <button type="button" onClick={sendReminders}>
                    Send upcoming reminders
                </button>
            </div>

            {sessions.length === 0 ? (
                <p>No sessions yet.</p>
            ) : (
                sessions.map((session) => {
                    const mentorId = idOf(session.mentor);
                    const learnerId = idOf(session.learner);
                    const iAmMentor = mentorId === me;
                    return (
                        <div key={session._id} className="sx-card">
                            <h3>{session.skill?.title}</h3>
                            <p>
                                Mentor: {session.mentor?.name} · Learner: {session.learner?.name}
                            </p>
                            <p>{new Date(session.scheduledAt).toLocaleString()}</p>
                            <p>
                                {session.duration} hour(s) · {session.credits} credits · {session.status}
                            </p>
                            <p className="sx-muted">
                                Attendance: learner {session.learnerConfirmed ? "yes" : "no"} · mentor{" "}
                                {session.mentorConfirmed ? "yes" : "no"}
                            </p>
                            {session.meetingLink && (
                                <p>
                                    <a href={session.meetingLink} target="_blank" rel="noreferrer">
                                        Join meeting
                                    </a>
                                </p>
                            )}
                            {(session.status === "confirmed" || session.status === "pending") && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        downloadCalendar(
                                            session.skill?.title || "Session",
                                            session.scheduledAt,
                                            session.meetingLink
                                        )
                                    }
                                >
                                    Add to calendar
                                </button>
                            )}
                            {session.notes?.map((note) => (
                                <p key={`${note.url}-${note.title}`}>
                                    Resource:{" "}
                                    <a href={note.url} target="_blank" rel="noreferrer">
                                        {note.title}
                                    </a>
                                </p>
                            ))}
                            <div className="sx-row">
                                {iAmMentor && session.status === "pending" && (
                                    <>
                                        <button type="button" className="sx-primary" onClick={() => act(session._id, "accept")}>
                                            Accept
                                        </button>
                                        <button type="button" onClick={() => act(session._id, "reject")}>
                                            Reject
                                        </button>
                                    </>
                                )}
                                {session.status === "confirmed" && (
                                    <>
                                        <button type="button" onClick={() => act(session._id, "confirm")}>
                                            Confirm I attended
                                        </button>
                                        {iAmMentor && (
                                            <button type="button" onClick={() => act(session._id, "complete")}>
                                                Mark complete
                                            </button>
                                        )}
                                    </>
                                )}
                                {session.status === "completed" && learnerId === me && (
                                    <button type="button" onClick={() => goTo("reviews")}>
                                        Leave a review
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        localStorage.setItem("chatRoom", `skillxchange-${session._id}`);
                                        goTo("chat");
                                    }}
                                >
                                    Open chat
                                </button>
                            </div>
                            {(session.status === "pending" || session.status === "confirmed") && (
                                <div className="sx-row" style={{ marginTop: 12 }}>
                                    <input
                                        type="datetime-local"
                                        aria-label="Suggest a new time"
                                        value={reschedule[session._id] || ""}
                                        onChange={(e) =>
                                            setReschedule((prev) => ({
                                                ...prev,
                                                [session._id]: e.target.value
                                            }))
                                        }
                                        style={{ padding: 10 }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!reschedule[session._id]) {
                                                setMessage("Pick a new date and time first.");
                                                return;
                                            }
                                            act(session._id, "reschedule", {
                                                scheduledAt: reschedule[session._id]
                                            });
                                        }}
                                    >
                                        Suggest new time
                                    </button>
                                </div>
                            )}
                            {iAmMentor && session.status !== "cancelled" && (
                                <div className="sx-row" style={{ marginTop: 12 }}>
                                    <input
                                        placeholder="Note title"
                                        aria-label="Note title"
                                        value={noteTitle[session._id] || ""}
                                        onChange={(e) =>
                                            setNoteTitle((prev) => ({
                                                ...prev,
                                                [session._id]: e.target.value
                                            }))
                                        }
                                        style={{ padding: 10 }}
                                    />
                                    <input
                                        placeholder="https://..."
                                        aria-label="Note URL"
                                        value={noteUrl[session._id] || ""}
                                        onChange={(e) =>
                                            setNoteUrl((prev) => ({
                                                ...prev,
                                                [session._id]: e.target.value
                                            }))
                                        }
                                        style={{ padding: 10, flex: 1 }}
                                    />
                                    <button type="button" onClick={() => addNote(session._id)}>
                                        Add resource
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })
            )}
        </div>
    );
}

export default Sessions;
