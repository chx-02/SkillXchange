import { useState } from "react";
import { apiSend, saveAuth } from "./api";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [showReset, setShowReset] = useState(false);
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");

    const finishAuth = (token: string, user?: { id?: string; name?: string; role?: string }) => {
        saveAuth(token, user);
        window.location.reload();
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        const { ok, data } = await apiSend(
            "/api/auth/login",
            "POST",
            { email, password },
            false
        );
        if (ok && data.token) finishAuth(data.token, data.user);
        else setMessage(data.message || "Login failed");
    };

    const googleDemo = async () => {
        if (!email) {
            setMessage("Enter the Google email to continue (demo OAuth).");
            return;
        }
        const { ok, data } = await apiSend(
            "/api/auth/google",
            "POST",
            { email, name: email.split("@")[0] },
            false
        );
        if (ok && data.token) finishAuth(data.token, data.user);
        else setMessage(data.message || "Login failed");
    };

    const sendReset = async () => {
        const { ok, data } = await apiSend(
            "/api/auth/forgot-password",
            "POST",
            { email },
            false
        );
        if (ok) setMessage(`Reset OTP (demo): ${data.otp}`);
        else setMessage(data.message);
    };

    const resetPassword = async () => {
        const { ok, data } = await apiSend(
            "/api/auth/reset-password",
            "POST",
            { email, otp, password: newPassword },
            false
        );
        setMessage(data.message);
        if (ok) setShowReset(false);
    };

    return (
        <div className="sx-page" style={{ maxWidth: 440 }}>
            <h1>SkillXchange</h1>
            <h2>Login</h2>
            <form onSubmit={handleLogin}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    aria-label="Email"
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{ width: "100%", padding: 10, marginBottom: 10 }}
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    aria-label="Password"
                    required
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ width: "100%", padding: 10, marginBottom: 10 }}
                />
                <button type="submit" style={{ width: "100%", padding: 10 }}>
                    Login
                </button>
            </form>
            <button
                type="button"
                onClick={googleDemo}
                style={{ width: "100%", padding: 10, marginTop: 10 }}
            >
                Continue with Google (demo)
            </button>
            <p>
                <button type="button" onClick={() => setShowReset(!showReset)}>
                    Forgot password?
                </button>
            </p>
            {showReset && (
                <div className="sx-card">
                    <button type="button" onClick={sendReset}>
                        Send reset OTP
                    </button>
                    <input
                        placeholder="OTP"
                        aria-label="Reset OTP"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        style={{ width: "100%", padding: 10, marginTop: 10 }}
                    />
                    <input
                        type="password"
                        placeholder="New password"
                        aria-label="New password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        style={{ width: "100%", padding: 10, marginTop: 10 }}
                    />
                    <button type="button" onClick={resetPassword} style={{ marginTop: 10 }}>
                        Reset password
                    </button>
                </div>
            )}
            {message && <p style={{ marginTop: 15 }}>{message}</p>}
        </div>
    );
}

export default Login;
