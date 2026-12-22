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
        localStorage.getItem("theme") === "dark"
    );
    const [fontScale, setFontScale] = useState(
        Number(localStorage.getItem("fontScale") || 16)
    );

    useEffect(() => {
        document.documentElement.dataset.theme = dark ? "dark" : "light";
        document.documentElement.style.setProperty(
            "--font-scale",
            `${fontScale}px`
        );
        localStorage.setItem("theme", dark ? "dark" : "light");
        localStorage.setItem("fontScale", String(fontScale));
    }, [dark, fontScale]);

    useEffect(() => {
        apiGet("/").then(({ ok }) => setApiUp(ok));
    }, []);

    const a11yBar = (
        <div
            className="sx-row"
            style={{
                justifyContent: "flex-end",
                padding: "10px 16px"
            }}
        >
            <button type="button" onClick={() => setDark(!dark)}>
                {dark ? "Light mode" : "Dark mode"}
            </button>
            <button
                type="button"
                onClick={() => setFontScale((value) => Math.max(14, value - 2))}
            >
                A-
            </button>
            <button
                type="button"
                onClick={() => setFontScale((value) => Math.min(22, value + 2))}
            >
                A+
            </button>
        </div>
    );

    const banner = !apiUp ? (
        <p className="sx-muted" style={{ padding: "0 16px" }} role="status">
            Backend is not reachable on port 5000. Start it with `npm run dev` in the backend folder, then refresh.
        </p>
    ) : null;

    if (!token) {
        return (
            <div>
                {a11yBar}
                {banner}
                <div style={{ maxWidth: 520, margin: "20px auto", padding: "0 16px" }}>
                    {!showRegister ? (
                        <>
                            <Login />
                            <p>Don't have an account?</p>
                            <button type="button" onClick={() => setShowRegister(true)}>
                                Register
                            </button>
                        </>
                    ) : (
                        <>
                            <Register />
                            <p>Already have an account?</p>
                            <button type="button" onClick={() => setShowRegister(false)}>
                                Login
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div>
            {a11yBar}
            <Home />
        </div>
    );
}

export default App;
