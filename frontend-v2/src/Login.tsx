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
        <div className="auth-form">
            <h1>Welcome back</h1>
            <p className="sx-muted">Log in to continue exchanging skills.</p>
            <form onSubmit={handleLogin}>
                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    aria-label="Email"
                    onChange={(e) => setEmail(e.target.value)}
                    required
                   
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    aria-label="Password"
                    required
                    onChange={(e) => setPassword(e.target.value)}
                   
                />
                <button type="submit">
                    Login
                </button>
            </form>
            <button
                type="button"
                onClick={googleDemo}
                style={{ marginTop: 12 }}
               
            >
                Continue with Google (demo)
            </button>
            <p>
                <button type="button" className="link-btn" onClick={() => setShowReset(!showReset)}>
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
                       
                    />
                    <input
                        type="password"
                        placeholder="New password"
                        aria-label="New password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                       
                    />
                    <button type="button" onClick={resetPassword}>
                        Reset password
                    </button>
                </div>
            )}
            {message && <p>{message}</p>}
        </div>
    );
}

export default Login;
