const express = require("express");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Review = require("../models/Review");
const authMiddleware = require("../middleware/authMiddleware");
const { LEARNING_PATHS } = require("../utils/categories");
const { escapeRegex } = require("../utils/validate");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
    try {
        const currentUser = await User.findById(req.userId);

        if (!currentUser) {
            return res.status(404).json({ message: "User not found" });
        }

        const wantedSkills = (currentUser.skillsWanted || []).filter(
            (item) => typeof item === "string" && item.trim()
        );

        if (wantedSkills.length === 0) {
            return res.json([]);
        }

        const matchedSkills = await Skill.find({
            mentor: { $ne: req.userId }
        }).populate(
            "mentor",
            "name skillsOffered skillsWanted availability reputationScore trustScore verified suspended"
        );

        const matches = [];

        for (const skill of matchedSkills) {
            if (!skill.mentor || skill.mentor.suspended) continue;

            const wanted = wantedSkills.some(
                (item) =>
                    skill.title.toLowerCase().includes(item.toLowerCase()) ||
                    item.toLowerCase().includes(skill.title.toLowerCase())
            );

            if (!wanted) continue;

            const reviews = await Review.find({ reviewee: skill.mentor._id });
            const avg = reviews.length
                ? reviews.reduce((sum, item) => sum + item.rating, 0) /
                  reviews.length
                : 3;

            let score = 55;
            score += Math.min(25, avg * 4);
            if (skill.mentor.verified) score += 8;
            if (skill.level === currentUser.experienceLevel) score += 7;
            if (skill.creditsPerHour <= 2) score += 5;
            score = Math.min(99, Math.round(score));

            matches.push({
                skillId: skill._id,
                skill: skill.title,
                description: skill.description,
                category: skill.category,
                level: skill.level,
                creditsPerHour: skill.creditsPerHour,
                fairPriceSuggestion: skill.fairPriceSuggestion,
                mentor: skill.mentor,
                matchScore: score,
                reputationScore: skill.mentor.reputationScore
            });
        }

        matches.sort((a, b) => b.matchScore - a.matchScore);
        res.json(matches);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/mutual", authMiddleware, async (req, res) => {
    try {
        const me = await User.findById(req.userId);
        const others = await User.find({
            _id: { $ne: req.userId },
            suspended: { $ne: true }
        }).select("-password -otp -otpExpires -email");

        const pairs = others.filter((other) => {
            const theyTeachWhatIWant = (other.skillsOffered || []).some((skill) =>
                (me.skillsWanted || []).some(
                    (wanted) => wanted.toLowerCase() === skill.toLowerCase()
                )
            );
            const iTeachWhatTheyWant = (me.skillsOffered || []).some((skill) =>
                (other.skillsWanted || []).some(
                    (wanted) => wanted.toLowerCase() === skill.toLowerCase()
                )
            );
            return theyTeachWhatIWant && iTeachWhatTheyWant;
        });

        res.json(pairs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/learning-path", authMiddleware, async (req, res) => {
    try {
        const requested = typeof req.query.goal === "string" ? req.query.goal : "";
        const goal = Object.hasOwn(LEARNING_PATHS, requested) ? requested : "Web Developer";
        const steps = LEARNING_PATHS[goal];
        const path = [];

        for (const step of steps) {
            const skill = await Skill.findOne({
                title: { $regex: escapeRegex(step), $options: "i" }
            }).populate("mentor", "name reputationScore");

            path.push({
                skill: step,
                listing: skill
                    ? {
                          skillId: skill._id,
                          title: skill.title,
                          mentor: skill.mentor,
                          creditsPerHour: skill.creditsPerHour
                      }
                    : null
            });
        }

        res.json({ goal, path });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
