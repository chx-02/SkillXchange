import { useEffect, useState } from "react";
import { apiGet } from "./api";

type Tx = {
    _id: string;
    type: string;
    amount: number;
    note: string;
    createdAt: string;
};

function Wallet() {
    const [credits, setCredits] = useState<number | null>(null);
    const [history, setHistory] = useState<Tx[]>([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    useEffect(() => {
        const load = async () => {
            const { ok, data } = await apiGet("/api/wallet", true);
            if (!ok) {
                setMessage(data.message || "Could not load wallet. Restart the backend if this keeps happening.");
                setLoading(false);
                return;
            }
            setCredits(data.credits);
            setHistory(Array.isArray(data.history) ? data.history : []);
            setLoading(false);
        };
        load();
    }, []);

    return (
        <div className="sx-page">
            <h1>Skill credit wallet</h1>
            <div className="sx-card" style={{ textAlign: "center" }}>
                <h2>Available credits</h2>
                {loading ? <p>Loading...</p> : <p style={{ fontSize: 48, margin: 12 }}>{credits}</p>}
                {message && <p>{message}</p>}
            </div>
            <div className="sx-card">
                <h3>How credits work</h3>
                <p>Teach a skill to earn credits. Learn a skill to spend them. 1 hour of teaching ≈ 1 credit, based on the listing price.</p>
            </div>
            <h2>Transaction history</h2>
            {history.length === 0 ? (
                <p className="sx-muted">No transactions yet.</p>
            ) : (
                history.map((item) => (
                    <div key={item._id} className="sx-card">
                        <strong>{item.type}</strong> · {item.amount} credits
                        <p>{item.note}</p>
                        <p className="sx-muted">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                ))
            )}
        </div>
    );
}

export default Wallet;
