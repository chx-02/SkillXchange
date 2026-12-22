import { useState } from "react";
import { apiSend, saveAuth } from "./api";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [issuedOtp, setIssuedOtp] = useState("");
    const [message, setMessage] = useState("");
    const [token, setToken] = useState("");

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        const { ok, data } = await apiSend(
            "/api/auth/register",
            "POST",
            { name, email, password },
            false
        );
        if (ok && data.token) {
            saveAuth(data.token, data.user);
            setToken(data.token);
            if (data.otp) {
                setIssuedOtp(data.otp);
                setMessage(`Registered. Demo email OTP: ${data.otp}`);
            } else {
                window.location.reload();
            }
        } else {
            setMessage(data.message || "Registration failed");
        }
    };

    const verify = async () => {
        const { ok, data } = await apiSend(
            "/api/auth/verify-otp",
            "POST",
            { email, otp },
            false
        );
        setMessage(data.message || (ok ? "Verified" : "Verification failed"));
        if (ok && token) {
            saveAuth(token, { name });
            window.location.reload();
        }
    };

    return (
        <div className="sx-page" style={{ maxWidth: 440 }}>
            <h1>SkillXchange</h1>
            <h2>Create Account</h2>
            <form onSubmit={handleRegister}>
                <input
                    type="text"
                    placeholder="Name"
                    aria-label="Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    style={{ width: "100%", padding: 10, marginBottom: 10 }}
                />
                <input
                    type="email"
                    placeholder="Email"
                    aria-label="Email"
                    value={email}
                    required
                    onChange={(e) => setEmail(e.target.value)}
                    style={{ width: "100%", padding: 10, marginBottom: 10 }}
                />
                <input
                    type="password"
                    placeholder="Password"
                    aria-label="Password"
                    value={password}
                    required
                    minLength={6}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ width: "100%", padding: 10, marginBottom: 10 }}
                />
                <button type="submit" style={{ width: "100%", padding: 10 }}>
                    Register
                </button>
            </form>
            {issuedOtp && (
                <div className="sx-card">
                    <label>Enter email OTP</label>
                    <input
                        value={otp}
                        aria-label="Email OTP"
                        onChange={(e) => setOtp(e.target.value)}
                        style={{ width: "100%", padding: 10, marginTop: 8 }}
                    />
                    <button type="button" onClick={verify} style={{ marginTop: 10 }}>
                        Verify email and continue
                    </button>
                </div>
            )}
            {message && <p style={{ marginTop: 15 }}>{message}</p>}
        </div>
    );
}

export default Register;
