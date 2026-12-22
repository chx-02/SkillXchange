const express = require("express");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Session = require("../models/Session");
const Review = require("../models/Review");
const authMiddleware = require("../middleware/authMiddleware");
const { recalculateScores } = require("../utils/scores");
const { isId, isHttpUrl, cleanText } = require("../utils/validate");

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

function cleanList(value) {
    if (!Array.isArray(value)) return undefined;
    return value
        .filter((item) => typeof item === "string")
        .map((item) => item.trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 50);
}

const router = express.Router();

router.get("/profile", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .select("-password -otp")
            .populate("wishlist", "title category creditsPerHour");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const completedSessions = await Session.countDocuments({
            $or: [{ learner: req.userId }, { mentor: req.userId }],
            status: "completed"
        });

        const reviews = await Review.find({ reviewee: req.userId });
        const avgRating = reviews.length
            ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
            : 0;

        await recalculateScores(req.userId);
        const fresh = await User.findById(req.userId)
            .select("-password -otp -otpExpires")
            .populate("wishlist", "title category creditsPerHour");

        res.json({
            ...fresh.toObject(),
            completedSessions,
            averageRating: Number(avgRating.toFixed(1))
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.put("/profile", authMiddleware, async (req, res) => {
    try {
        const {
            bio,
            photo,
            skillsOffered,
            skillsWanted,
            languages,
            location,
            availability,
            experienceLevel
        } = req.body;

        if (photo && (!isHttpUrl(photo) || photo.length > 2000)) {
            return res.status(400).json({
                message: "Photo must be a valid http(s) URL"
            });
        }

        if (experienceLevel !== undefined && !LEVELS.includes(experienceLevel)) {
            return res.status(400).json({ message: "Invalid experience level" });
        }

        const updates = {
            bio: typeof bio === "string" ? cleanText(bio, 1000) : undefined,
            photo: typeof photo === "string" ? photo : undefined,
            skillsOffered: cleanList(skillsOffered),
            skillsWanted: cleanList(skillsWanted),
            languages: cleanList(languages),
            location: typeof location === "string" ? cleanText(location, 120) : undefined,
            availability: typeof availability === "string" ? cleanText(availability, 200) : undefined,
            experienceLevel
        };

        Object.keys(updates).forEach((key) => {
            if (updates[key] === undefined) delete updates[key];
        });

        const user = await User.findByIdAndUpdate(req.userId, updates, {
            new: true
        }).select("-password -otp");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({
            message: "Profile updated successfully",
            user
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/wishlist/:skillId", authMiddleware, async (req, res) => {
    try {
        if (!isId(req.params.skillId)) {
            return res.status(404).json({ message: "Skill not found" });
        }

        const skill = await Skill.findById(req.params.skillId);

        if (!skill) {
            return res.status(404).json({ message: "Skill not found" });
        }

        const user = await User.findById(req.userId);
        const already = user.wishlist.some(
            (id) => id.toString() === req.params.skillId
        );

        if (already) {
            user.wishlist = user.wishlist.filter(
                (id) => id.toString() !== req.params.skillId
            );
        } else {
            user.wishlist.push(req.params.skillId);
        }

        await user.save();

        res.json({
            message: already ? "Removed from wishlist" : "Saved to wishlist",
            wishlist: user.wishlist
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
