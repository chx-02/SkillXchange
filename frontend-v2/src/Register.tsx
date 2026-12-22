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
        <div className="auth-form">
            <h1>Create your account</h1>
            <p className="sx-muted">Join SkillXchange and get 5 free credits.</p>
            <form onSubmit={handleRegister}>
                <input
                    type="text"
                    placeholder="Name"
                    aria-label="Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                   
                />
                <input
                    type="email"
                    placeholder="Email"
                    aria-label="Email"
                    value={email}
                    required
                    onChange={(e) => setEmail(e.target.value)}
                   
                />
                <input
                    type="password"
                    placeholder="Password"
                    aria-label="Password"
                    value={password}
                    required
                    minLength={6}
                    onChange={(e) => setPassword(e.target.value)}
                   
                />
                <button type="submit">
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
                       
                    />
                    <button type="button" onClick={verify}>
                        Verify email and continue
                    </button>
                </div>
            )}
            {message && <p>{message}</p>}
        </div>
    );
}

export default Register;
