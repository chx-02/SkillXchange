import { useEffect, useMemo, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { API, apiGet } from "./api";

type ChatMessage = {
    _id?: string;
    sender: string;
    text: string;
    room?: string;
};

type Session = {
    _id: string;
    skill: { title: string };
    mentor: { name: string };
    learner: { name: string };
};

function Chat() {
    const [room, setRoom] = useState(
        localStorage.getItem("chatRoom") || "skillxchange-demo"
    );
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [sessions, setSessions] = useState<Session[]>([]);
    const [status, setStatus] = useState("Connecting...");
    const socketRef = useRef<Socket | null>(null);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const rooms = useMemo(() => {
        const list = [
            { id: "skillxchange-demo", label: "Community room" },
            ...sessions.map((session) => ({
                id: `skillxchange-${session._id}`,
                label: `${session.skill?.title} with ${session.mentor?.name} / ${session.learner?.name}`
            }))
        ];
        if (room && !list.some((item) => item.id === room)) {
            list.unshift({ id: room, label: "Current session chat" });
        }
        return list;
    }, [sessions, room]);

    useEffect(() => {
        apiGet("/api/sessions/my", true).then(({ ok, data }) => {
            if (ok && Array.isArray(data)) setSessions(data);
        });
    }, []);

    useEffect(() => {
        let active = true;
        const socket = io(API, {
            auth: { token: localStorage.getItem("token") || "" }
        });
        socketRef.current = socket;

        // Join on every (re)connect so the room survives dropped connections.
        socket.on("connect", () => {
            setStatus("Connected");
            socket.emit("join_room", room);
        });
        socket.on("disconnect", () => setStatus("Disconnected"));
        socket.on("connect_error", (error) =>
            setStatus(
                error.message === "Unauthorized"
                    ? "Please log in again to chat"
                    : "Cannot reach chat server"
            )
        );

        const onReceive = (data: ChatMessage) => {
            if (data.room && data.room !== room) return;
            setMessages((previous) => [...previous, data]);
        };
        socket.on("receive_message", onReceive);

        setMessages([]);
        apiGet(`/api/messages/${encodeURIComponent(room)}`, true).then(({ ok, data }) => {
            if (!active) return;
            if (ok && Array.isArray(data)) {
                // Keep anything that arrived live while history was loading.
                setMessages((live) => [...data, ...live]);
            }
        });

        return () => {
            active = false;
            socket.off("receive_message", onReceive);
            socket.disconnect();
            socketRef.current = null;
        };
    }, [room]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ block: "end" });
    }, [messages]);

    const sendMessage = () => {
        if (!message.trim() || !socketRef.current) return;
        socketRef.current.emit("send_message", {
            room,
            text: message.trim()
        });
        setMessage("");
    };

    return (
        <div className="sx-page">
            <h1>Chat</h1>
            <p className="sx-muted">
                Talk with your learning partner in a session room, or use the community room. {status}.
            </p>
            <label>Room</label>
            <select
                className="sx-input"
                aria-label="Chat room"
                value={room}
                onChange={(e) => {
                    setRoom(e.target.value);
                    localStorage.setItem("chatRoom", e.target.value);
                }}
            >
                {rooms.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.label}
                    </option>
                ))}
            </select>
            <div className="sx-card" style={{ minHeight: 280 }}>
                {messages.length === 0 ? (
                    <p>No messages yet. Start the conversation.</p>
                ) : (
                    messages.map((msg, index) => (
                        <p key={msg._id || `${msg.sender}-${index}`}>
                            <strong>{msg.sender}:</strong> {msg.text}
                        </p>
                    ))
                )}
                <div ref={bottomRef} />
            </div>
            <div className="sx-row" style={{ marginTop: 12 }}>
                <input
                    value={message}
                    aria-label="Message"
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") sendMessage();
                    }}
                    placeholder="Type a message..."
                    style={{ flex: 1, padding: 12 }}
                />
                <button type="button" className="sx-primary" onClick={sendMessage}>
                    Send
                </button>
            </div>
        </div>
    );
}

export default Chat;
