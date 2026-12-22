import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, currentUserId, idOf } from "./api";

type Session = {
    _id: string;
    status: string;
    skill: { title: string };
    mentor: { _id: string; name: string };
    learner: { _id: string; name: string };
};

type Review = {
    _id: string;
    rating: number;
    communication: number;
    knowledge: number;
    punctuality: number;
    comment: string;
    helpfulVotes: number;
    notHelpfulVotes: number;
    reviewer: { name: string };
};

function Reviews() {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [selectedSession, setSelectedSession] = useState("");
    const [rating, setRating] = useState(5);
    const [communication, setCommunication] = useState(5);
    const [knowledge, setKnowledge] = useState(5);
    const [punctuality, setPunctuality] = useState(5);
    const [comment, setComment] = useState("");
    const [message, setMessage] = useState("");
    const me = currentUserId();

    const load = useCallback(async () => {
        const { ok, data } = await apiGet("/api/sessions/my", true);
        if (!ok) return;
        if (Array.isArray(data)) setSessions(data);
        if (!me) return;
        const mine = await apiGet(`/api/reviews/user/${me}`);
        if (mine.ok && Array.isArray(mine.data)) setReviews(mine.data);
    }, [me]);

    useEffect(() => {
        load();
    }, [load]);

    const submitReview = async () => {
        if (!selectedSession) {
            setMessage("Please select a completed session.");
            return;
        }
        const { ok, data } = await apiSend("/api/reviews", "POST", {
            sessionId: selectedSession,
            rating,
            communication,
            knowledge,
            punctuality,
            comment
        });
        setMessage(ok ? "Review submitted successfully!" : data.message);
        if (ok) {
            setSelectedSession("");
            setComment("");
            load();
        }
    };

    const vote = async (id: string, helpful: boolean) => {
        await apiSend(`/api/reviews/${id}/vote`, "PATCH", { helpful });
        load();
    };

    const completedSessions = sessions.filter(
        (session) => session.status === "completed" && idOf(session.learner) === me
    );

    const stars = (label: string, value: number, setter: (n: number) => void) => (
        <>
            <label>{label}</label>
            <select
                aria-label={label}
                value={value}
                onChange={(e) => setter(Number(e.target.value))}
                style={{ padding: 10, margin: "8px 0 16px", display: "block" }}
            >
                <option value={5}>5 — Excellent</option>
                <option value={4}>4 — Very good</option>
                <option value={3}>3 — Good</option>
                <option value={2}>2 — Poor</option>
                <option value={1}>1 — Very poor</option>
            </select>
        </>
    );

    return (
        <div className="sx-page">
            <h1>Reviews & ratings</h1>
            <div className="sx-card">
                <h2>Rate your mentor</h2>
                {completedSessions.length === 0 ? (
                    <p>You don't have any completed learner sessions to review yet.</p>
                ) : (
                    <>
                        <label>Completed session</label>
                        <select
                            className="sx-input"
                            aria-label="Completed session"
                            value={selectedSession}
                            onChange={(e) => setSelectedSession(e.target.value)}
                        >
                            <option value="">Select a session</option>
                            {completedSessions.map((session) => (
                                <option key={session._id} value={session._id}>
                                    {session.skill?.title} — {session.mentor?.name}
                                </option>
                            ))}
                        </select>
                        {stars("Overall", rating, setRating)}
                        {stars("Communication", communication, setCommunication)}
                        {stars("Knowledge", knowledge, setKnowledge)}
                        {stars("Punctuality", punctuality, setPunctuality)}
                        <label>Comment</label>
                        <textarea
                            className="sx-input"
                            aria-label="Comment"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            rows={4}
                            placeholder="What went well?"
                        />
                        <button type="button" className="sx-primary" onClick={submitReview}>
                            Submit review
                        </button>
                    </>
                )}
                {message && <p>{message}</p>}
            </div>

            <h2>Reviews about you</h2>
            {reviews.length === 0 ? (
                <p className="sx-muted">No reviews yet.</p>
            ) : (
                reviews.map((review) => (
                    <div key={review._id} className="sx-card">
                        <p>
                            <strong>{review.rating}/5</strong> from {review.reviewer?.name}
                        </p>
                        <p className="sx-muted">
                            Communication {review.communication} · Knowledge {review.knowledge} ·
                            Punctuality {review.punctuality}
                        </p>
                        <p>{review.comment}</p>
                        <div className="sx-row">
                            <button type="button" onClick={() => vote(review._id, true)}>
                                Helpful ({review.helpfulVotes})
                            </button>
                            <button type="button" onClick={() => vote(review._id, false)}>
                                Not helpful ({review.notHelpfulVotes})
                            </button>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

export default Reviews;
