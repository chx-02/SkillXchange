import { useEffect, useState } from "react";
import Home from "./Home";
import Login from "./Login";
import Register from "./Register";
import { apiGet } from "./api";

function App() {
    const [token] = useState(localStorage.getItem("token"));
    const [showRegister, setShowRegister] = useState(false);
    const [apiUp, setApiUp] = useState(true);
    const [dark, setDark] = useState(
        localStorage.getItem("theme") === "dark" ||
            (localStorage.getItem("theme") === null &&
                window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
    const [fontScale, setFontScale] = useState(
        Number(localStorage.getItem("fontScale") || 16)
    );

    useEffect(() => {
        document.documentElement.dataset.theme = dark ? "dark" : "light";
        document.documentElement.style.setProperty("--font-scale", `${fontScale}px`);
        localStorage.setItem("theme", dark ? "dark" : "light");
        localStorage.setItem("fontScale", String(fontScale));
    }, [dark, fontScale]);

    useEffect(() => {
        const onTheme = () => setDark((value) => !value);
        window.addEventListener("sx-theme", onTheme);
        return () => window.removeEventListener("sx-theme", onTheme);
    }, []);

    useEffect(() => {
        apiGet("/").then(({ ok }) => setApiUp(ok));
    }, []);

    const banner = !apiUp ? (
        <p className="notice" role="status">
            Can't reach the backend on port 5000. Start it with <code>npm run dev</code> in the
            backend folder, then refresh.
        </p>
    ) : null;

    if (!token) {
        return (
            <div className="auth">
                <section className="auth-hero">
                    <div className="brand">
                        <span className="brand-mark">S</span>
                        SkillXchange
                    </div>
                    <h1>Learn by teaching.<br />Teach by learning.</h1>
                    <p>Swap skills with people around you and earn credits every time you share what you know.</p>
                    <ul>
                        <li>Match with people who teach what you want to learn</li>
                        <li>Book sessions and chat in real time</li>
                        <li>Earn credits, badges and certificates</li>
                    </ul>
                </section>
                <section className="auth-side">
                    <div className="auth-tools">
                        <button type="button" onClick={() => setDark(!dark)}>
                            {dark ? "Light mode" : "Dark mode"}
                        </button>
                        <button
                            type="button"
                            aria-label="Smaller text"
                            onClick={() => setFontScale((v) => Math.max(14, v - 2))}
                        >
                            A-
                        </button>
                        <button
                            type="button"
                            aria-label="Larger text"
                            onClick={() => setFontScale((v) => Math.min(22, v + 2))}
                        >
                            A+
                        </button>
                    </div>
                    <div className="auth-body">
                        <div style={{ width: "100%", maxWidth: 400 }}>
                            {banner}
                            {!showRegister ? (
                                <>
                                    <Login />
                                    <div className="auth-switch">
                                        Don't have an account?
                                        <button type="button" onClick={() => setShowRegister(true)}>
                                            Register
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <Register />
                                    <div className="auth-switch">
                                        Already have an account?
                                        <button type="button" onClick={() => setShowRegister(false)}>
                                            Log in
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <>
            {banner}
            <Home />
        </>
    );
}

export default App;
