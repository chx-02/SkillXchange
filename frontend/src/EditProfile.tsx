import { useEffect, useState } from "react";
import { apiGet, apiSend } from "./api";

function EditProfile() {
    const [bio, setBio] = useState("");
    const [photo, setPhoto] = useState("");
    const [skillsOffered, setSkillsOffered] = useState("");
    const [skillsWanted, setSkillsWanted] = useState("");
    const [languages, setLanguages] = useState("");
    const [location, setLocation] = useState("");
    const [availability, setAvailability] = useState("");
    const [experienceLevel, setExperienceLevel] = useState("Beginner");
    const [message, setMessage] = useState("");

    useEffect(() => {
        apiGet("/api/user/profile", true).then(({ ok, data }) => {
            if (!ok) return;
            setBio(data.bio || "");
            setPhoto(data.photo || "");
            setSkillsOffered((data.skillsOffered || []).join(", "));
            setSkillsWanted((data.skillsWanted || []).join(", "));
            setLanguages((data.languages || []).join(", "));
            setLocation(data.location || "");
            setAvailability(data.availability || "");
            setExperienceLevel(data.experienceLevel || "Beginner");
        });
    }, []);

    const split = (value: string) =>
        value
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        const { ok, data } = await apiSend("/api/user/profile", "PUT", {
            bio,
            photo,
            skillsOffered: split(skillsOffered),
            skillsWanted: split(skillsWanted),
            languages: split(languages),
            location,
            availability,
            experienceLevel
        });
        setMessage(ok ? "Profile updated successfully!" : data.message);
    };

    const field = (
        label: string,
        value: string,
        setter: (value: string) => void,
        multiline = false
    ) => (
        <>
            <label>{label}</label>
            {multiline ? (
                <textarea
                    aria-label={label}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    style={{ width: "100%", padding: 10, margin: "8px 0 16px" }}
                />
            ) : (
                <input
                    aria-label={label}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    style={{ width: "100%", padding: 10, margin: "8px 0 16px" }}
                />
            )}
        </>
    );

    return (
        <div className="sx-page" style={{ maxWidth: 560 }}>
            <h1>Edit Profile</h1>
            <form onSubmit={handleUpdate} className="sx-card">
                {field("Photo URL", photo, setPhoto)}
                {field("Bio", bio, setBio, true)}
                {field("Skills I can teach", skillsOffered, setSkillsOffered)}
                {field("Skills I want to learn", skillsWanted, setSkillsWanted)}
                {field("Languages", languages, setLanguages)}
                {field("Location (optional)", location, setLocation)}
                {field("Availability", availability, setAvailability)}
                <label>Experience level</label>
                <select
                    aria-label="Experience level"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    style={{ width: "100%", padding: 10, margin: "8px 0 16px" }}
                >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                </select>
                <button type="submit" style={{ width: "100%", padding: 12 }}>
                    Save Profile
                </button>
            </form>
            {message && <p style={{ marginTop: 15 }}>{message}</p>}
        </div>
    );
}

export default EditProfile;
