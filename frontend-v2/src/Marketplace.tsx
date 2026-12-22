import { useCallback, useEffect, useState } from "react";
import { apiGet, apiSend, currentUserId, goTo, idOf } from "./api";

type Skill = {
    _id: string;
    title: string;
    description: string;
    category: string;
    level: string;
    language: string;
    creditsPerHour: number;
    fairPriceSuggestion: number;
    estimatedHours: number;
    availableSlots: string;
    mentorRating: number;
    mentor: {
        _id: string;
        name: string;
        verified?: boolean;
        reputationScore?: number;
        availability?: string;
    };
};

function Marketplace() {
    const [skills, setSkills] = useState<Skill[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [wishlist, setWishlist] = useState<string[]>([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [level, setLevel] = useState("All");
    const [language, setLanguage] = useState("All");
    const [minCredits, setMinCredits] = useState("");
    const [maxCredits, setMaxCredits] = useState("");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [newCategory, setNewCategory] = useState("Programming");
    const [newLevel, setNewLevel] = useState("Beginner");
    const [creditsPerHour, setCreditsPerHour] = useState(1);
    const [estimatedHours, setEstimatedHours] = useState(20);
    const [availableSlots, setAvailableSlots] = useState("Weekends");
    const [skillLanguage, setSkillLanguage] = useState("English");
    const [message, setMessage] = useState("");

    const loadCategories = useCallback(async () => {
        const { ok, data } = await apiGet("/api/skills/categories");
        const names =
            ok && Array.isArray(data)
                ? data
                      .map((item: unknown) =>
                          typeof item === "string"
                              ? item
                              : item && typeof item === "object" && "name" in item
                                ? String((item as { name: string }).name)
                                : ""
                      )
                      .filter(Boolean)
                : [];
        const fallback = ["Programming", "Music", "Design", "Languages", "Career"];
        const list = names.length ? names : fallback;
        setCategories(list);
        setNewCategory(list[0]);
    }, []);

    const loadWishlist = useCallback(async () => {
        const { ok, data } = await apiGet("/api/user/profile", true);
        if (ok) {
            setWishlist((data.wishlist || []).map((item: { _id: string } | string) => idOf(item)));
        }
    }, []);

    const fetchSkills = useCallback(async () => {
        const params = new URLSearchParams({
            search,
            category,
            level,
            language
        });
        if (minCredits) params.set("minCredits", minCredits);
        if (maxCredits) params.set("maxCredits", maxCredits);
        const { ok, data } = await apiGet(`/api/skills?${params.toString()}`);
        if (ok && Array.isArray(data)) setSkills(data);
        else setMessage(data.message || "Could not load skills.");
    }, [search, category, level, language, minCredits, maxCredits]);

    useEffect(() => {
        loadCategories();
        loadWishlist();
    }, [loadCategories, loadWishlist]);

    // Filters apply live (debounced); the Search button and Enter still run it immediately.
    useEffect(() => {
        const timer = setTimeout(fetchSkills, 300);
        return () => clearTimeout(timer);
    }, [fetchSkills]);

    const addSkill = async () => {
        if (!title.trim()) {
            setMessage("Skill title is required.");
            return;
        }
        const { ok, data } = await apiSend("/api/skills", "POST", {
            title,
            description,
            category: newCategory,
            level: newLevel,
            creditsPerHour,
            estimatedHours,
            availableSlots,
            language: skillLanguage
        });
        if (!ok) {
            setMessage(data.message || "Failed to add skill");
            return;
        }
        setMessage("Skill added successfully!");
        setTitle("");
        setDescription("");
        fetchSkills();
    };

    const toggleWishlist = async (skillId: string) => {
        const { ok, data } = await apiSend(`/api/user/wishlist/${skillId}`, "POST");
        if (!ok) {
            setMessage(data.message);
            return;
        }
        setWishlist((data.wishlist || []).map((id: unknown) => idOf(id)));
        setMessage(data.message);
    };

    const learnSkill = (skill: Skill) => {
        if (idOf(skill.mentor) && idOf(skill.mentor) === currentUserId()) {
            setMessage("You cannot book a session with yourself. Ask another learner to book this listing.");
            return;
        }
        localStorage.setItem("selectedSkill", skill._id);
        goTo("sessions");
    };

    return (
        <div className="sx-page">
            <h1>Skill Marketplace</h1>
            <p className="sx-muted">Find people who can teach you, or list a skill you can share.</p>

            <div className="sx-card">
                <h2>Find a skill</h2>
                <input
                    className="sx-input"
                    value={search}
                    aria-label="Search skills"
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") fetchSkills();
                    }}
                    placeholder="Search for Python, Guitar, Photography..."
                />
                <div className="sx-row">
                    <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                        <option value="All">All categories</option>
                        {categories.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                    <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
                        <option value="All">All levels</option>
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Advanced</option>
                    </select>
                    <select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                        <option value="All">All languages</option>
                        <option>English</option>
                        <option>Hindi</option>
                        <option>Spanish</option>
                        <option>French</option>
                    </select>
                    <input
                        type="number"
                        min="0"
                        placeholder="Min credits"
                        aria-label="Min credits"
                        value={minCredits}
                        onChange={(e) => setMinCredits(e.target.value)}
                        style={{ width: 120, padding: 10 }}
                    />
                    <input
                        type="number"
                        min="0"
                        placeholder="Max credits"
                        aria-label="Max credits"
                        value={maxCredits}
                        onChange={(e) => setMaxCredits(e.target.value)}
                        style={{ width: 120, padding: 10 }}
                    />
                    <button type="button" className="sx-primary" onClick={fetchSkills}>
                        Search
                    </button>
                </div>
            </div>

            <div className="sx-card">
                <h2>Teach a skill</h2>
                <input
                    className="sx-input"
                    value={title}
                    aria-label="Skill title"
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Skill title"
                />
                <textarea
                    className="sx-input"
                    value={description}
                    aria-label="Skill description"
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What will learners get from this?"
                    rows={3}
                />
                <div className="sx-row">
                    <select aria-label="New category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                        {categories.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                    <select aria-label="New level" value={newLevel} onChange={(e) => setNewLevel(e.target.value)}>
                        <option>Beginner</option>
                        <option>Intermediate</option>
                        <option>Advanced</option>
                    </select>
                    <input
                        aria-label="Language taught"
                        value={skillLanguage}
                        onChange={(e) => setSkillLanguage(e.target.value)}
                        placeholder="Language"
                        style={{ padding: 10, width: 140 }}
                    />
                    <input
                        type="number"
                        min="1"
                        aria-label="Credits per hour"
                        value={creditsPerHour}
                        onChange={(e) => setCreditsPerHour(Number(e.target.value))}
                        style={{ width: 90, padding: 10 }}
                    />
                    <input
                        type="number"
                        min="1"
                        aria-label="Estimated hours"
                        value={estimatedHours}
                        onChange={(e) => setEstimatedHours(Number(e.target.value))}
                        style={{ width: 90, padding: 10 }}
                    />
                    <input
                        aria-label="Available slots"
                        value={availableSlots}
                        onChange={(e) => setAvailableSlots(e.target.value)}
                        placeholder="Availability"
                        style={{ padding: 10, width: 160 }}
                    />
                    <button type="button" className="sx-primary" onClick={addSkill}>
                        Add skill
                    </button>
                </div>
                {message && <p>{message}</p>}
            </div>

            <h2 style={{ marginTop: 32 }}>Available skills</h2>
            {skills.length === 0 ? (
                <p>No skills found.</p>
            ) : (
                skills.map((skill) => (
                    <div key={skill._id} className="sx-card">
                        <h2>{skill.title}</h2>
                        <p>{skill.description}</p>
                        <p>
                            <strong>{skill.mentor?.name || "Unknown mentor"}</strong>
                            {skill.mentor?.verified ? " · verified" : ""} · rating{" "}
                            {skill.mentorRating || "—"} · reputation{" "}
                            {skill.mentor?.reputationScore ?? "—"}
                        </p>
                        <p>
                            {skill.category} · {skill.level} · {skill.language} · {skill.creditsPerHour}{" "}
                            credit/hour · suggested {skill.fairPriceSuggestion}
                        </p>
                        <p className="sx-muted">
                            {skill.estimatedHours} estimated hours · slots: {skill.availableSlots}
                        </p>
                        <div className="sx-row">
                            <button type="button" className="sx-primary" onClick={() => learnSkill(skill)}>
                                Book this skill
                            </button>
                            <button type="button" onClick={() => toggleWishlist(skill._id)}>
                                {wishlist.includes(skill._id) ? "Remove from wishlist" : "Save to wishlist"}
                            </button>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

export default Marketplace;
