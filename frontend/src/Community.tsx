import { useEffect, useState } from "react";
import { apiGet, apiSend, currentUserId, idOf } from "./api";

type Post = {
    _id: string;
    title: string;
    body: string;
    votes: number;
    author: { name: string };
    replies: { body: string; author: { name: string } }[];
};

type Challenge = {
    _id: string;
    title: string;
    theme: string;
    description: string;
    bonusCredits: number;
    active: boolean;
    participants: string[];
};

type EventItem = {
    _id: string;
    title: string;
    type: string;
    description: string;
    scheduledAt: string;
    attendees: string[];
};

type Resource = {
    _id: string;
    title: string;
    kind: string;
    url: string;
    skill: string;
    addedBy?: { name: string };
};

function Community() {
    const [tab, setTab] = useState<"forum" | "challenges" | "events" | "resources">("forum");
    const [posts, setPosts] = useState<Post[]>([]);
    const [challenges, setChallenges] = useState<Challenge[]>([]);
    const [events, setEvents] = useState<EventItem[]>([]);
    const [resources, setResources] = useState<Resource[]>([]);
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [reply, setReply] = useState<Record<string, string>>({});
    const [resTitle, setResTitle] = useState("");
    const [resUrl, setResUrl] = useState("");
    const [resKind, setResKind] = useState("article");
    const [resSkill, setResSkill] = useState("");
    const [message, setMessage] = useState("");
    const me = currentUserId();

    const load = async () => {
        const [forum, ch, ev, res] = await Promise.all([
            apiGet("/api/community/forum"),
            apiGet("/api/community/challenges"),
            apiGet("/api/community/events"),
            apiGet("/api/community/resources")
        ]);
        if (forum.ok && Array.isArray(forum.data)) setPosts(forum.data);
        else if (!forum.ok) setMessage(forum.data.message || "Could not load community data.");
        if (ch.ok && Array.isArray(ch.data)) setChallenges(ch.data);
        if (ev.ok && Array.isArray(ev.data)) setEvents(ev.data);
        if (res.ok && Array.isArray(res.data)) setResources(res.data);
    };

    useEffect(() => {
        load();
    }, []);

    const createPost = async () => {
        if (!title.trim() || !body.trim()) {
            setMessage("Title and body are required.");
            return;
        }
        const { ok, data } = await apiSend("/api/community/forum", "POST", { title, body });
        setMessage(ok ? "Posted." : data.message);
        if (ok) {
            setTitle("");
            setBody("");
            load();
        }
    };

    return (
        <div className="sx-page">
            <h1>Community</h1>
            <div className="sx-tabs">
                {(["forum", "challenges", "events", "resources"] as const).map((item) => (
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

            {tab === "forum" && (
                <>
                    <div className="sx-card">
                        <h2>New post</h2>
                        <input
                            className="sx-input"
                            aria-label="Post title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Title"
                        />
                        <textarea
                            className="sx-input"
                            aria-label="Post body"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={4}
                            placeholder="Ask a question or share a tip"
                        />
                        <button type="button" className="sx-primary" onClick={createPost}>
                            Publish
                        </button>
                    </div>
                    {!posts.length && <p className="sx-muted">No posts yet. Start the first thread.</p>}
                    {posts.map((post) => (
                        <div key={post._id} className="sx-card">
                            <h3>{post.title}</h3>
                            <p className="sx-muted">
                                {post.author?.name} · {post.votes} votes
                            </p>
                            <p>{post.body}</p>
                            <div className="sx-row">
                                <button
                                    type="button"
                                    onClick={async () => {
                                        await apiSend(`/api/community/forum/${post._id}/vote`, "PATCH", {
                                            down: false
                                        });
                                        load();
                                    }}
                                >
                                    Upvote
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        await apiSend(`/api/community/forum/${post._id}/vote`, "PATCH", {
                                            down: true
                                        });
                                        load();
                                    }}
                                >
                                    Downvote
                                </button>
                            </div>
                            {post.replies?.map((item, index) => (
                                <p key={index}>
                                    <strong>{item.author?.name}:</strong> {item.body}
                                </p>
                            ))}
                            <div className="sx-row">
                                <input
                                    placeholder="Reply"
                                    aria-label={`Reply to ${post.title}`}
                                    value={reply[post._id] || ""}
                                    onChange={(e) =>
                                        setReply((prev) => ({ ...prev, [post._id]: e.target.value }))
                                    }
                                    style={{ flex: 1, padding: 10 }}
                                />
                                <button
                                    type="button"
                                    onClick={async () => {
                                        await apiSend(`/api/community/forum/${post._id}/reply`, "POST", {
                                            body: reply[post._id]
                                        });
                                        setReply((prev) => ({ ...prev, [post._id]: "" }));
                                        load();
                                    }}
                                >
                                    Reply
                                </button>
                            </div>
                        </div>
                    ))}
                </>
            )}

            {tab === "challenges" && !challenges.length && (
                <p className="sx-muted">No challenges right now.</p>
            )}
            {tab === "challenges" &&
                challenges.map((challenge) => (
                    <div key={challenge._id} className="sx-card">
                        <h3>{challenge.title}</h3>
                        <p>
                            {challenge.theme} · +{challenge.bonusCredits} credits
                        </p>
                        <p>{challenge.description}</p>
                        <p className="sx-muted">
                            {challenge.participants?.length || 0} joined ·{" "}
                            {challenge.active ? "open" : "closed"}
                        </p>
                        {challenge.active && (
                            <div className="sx-row">
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const { data } = await apiSend(
                                            `/api/community/challenges/${challenge._id}/join`,
                                            "POST"
                                        );
                                        setMessage(data.message || "Joined");
                                        load();
                                    }}
                                >
                                    Join
                                </button>
                                {challenge.participants?.some((id) => idOf(id) === me) && (
                                    <button
                                        type="button"
                                        className="sx-primary"
                                        onClick={async () => {
                                            const { data } = await apiSend(
                                                `/api/community/challenges/${challenge._id}/win`,
                                                "POST"
                                            );
                                            setMessage(data.message || "Submitted");
                                            load();
                                        }}
                                    >
                                        Claim completion bonus
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                ))}

            {tab === "events" && !events.length && (
                <p className="sx-muted">No upcoming events.</p>
            )}
            {tab === "events" &&
                events.map((event) => (
                    <div key={event._id} className="sx-card">
                        <h3>{event.title}</h3>
                        <p>
                            {event.type} · {new Date(event.scheduledAt).toLocaleString()}
                        </p>
                        <p>{event.description}</p>
                        <p className="sx-muted">{event.attendees?.length || 0} registered</p>
                        <button
                            type="button"
                            className="sx-primary"
                            onClick={async () => {
                                await apiSend(`/api/community/events/${event._id}/register`, "POST");
                                setMessage("Registered.");
                                load();
                            }}
                        >
                            Register
                        </button>
                    </div>
                ))}

            {tab === "resources" && (
                <>
                    <div className="sx-card">
                        <h2>Share a resource</h2>
                        <input
                            className="sx-input"
                            aria-label="Resource title"
                            value={resTitle}
                            onChange={(e) => setResTitle(e.target.value)}
                            placeholder="Title"
                        />
                        <input
                            className="sx-input"
                            aria-label="Resource URL"
                            value={resUrl}
                            onChange={(e) => setResUrl(e.target.value)}
                            placeholder="https://"
                        />
                        <div className="sx-row">
                            <select
                                aria-label="Resource type"
                                value={resKind}
                                onChange={(e) => setResKind(e.target.value)}
                            >
                                <option>article</option>
                                <option>PDF</option>
                                <option>notes</option>
                                <option>video</option>
                                <option>template</option>
                                <option>other</option>
                            </select>
                            <input
                                aria-label="Related skill"
                                value={resSkill}
                                onChange={(e) => setResSkill(e.target.value)}
                                placeholder="Related skill"
                                style={{ padding: 10 }}
                            />
                            <button
                                type="button"
                                className="sx-primary"
                                onClick={async () => {
                                    const { ok, data } = await apiSend("/api/community/resources", "POST", {
                                        title: resTitle,
                                        url: resUrl,
                                        kind: resKind,
                                        skill: resSkill
                                    });
                                    setMessage(ok ? "Resource added." : data.message);
                                    if (ok) {
                                        setResTitle("");
                                        setResUrl("");
                                        load();
                                    }
                                }}
                            >
                                Add
                            </button>
                        </div>
                    </div>
                    {!resources.length && <p className="sx-muted">No shared resources yet.</p>}
                    {resources.map((resource) => (
                        <div key={resource._id} className="sx-card">
                            <h3>{resource.title}</h3>
                            <p>
                                {resource.kind} · {resource.skill || "general"} · {resource.addedBy?.name}
                            </p>
                            <a href={resource.url} target="_blank" rel="noreferrer">
                                Open resource
                            </a>
                        </div>
                    ))}
                </>
            )}
        </div>
    );
}

export default Community;
