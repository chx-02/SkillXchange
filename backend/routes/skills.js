const express = require("express");
const Skill = require("../models/Skill");
const Review = require("../models/Review");
const Category = require("../models/Category");
const authMiddleware = require("../middleware/authMiddleware");
const { DEFAULT_CATEGORIES } = require("../utils/categories");
const { escapeRegex, cleanText } = require("../utils/validate");

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const router = express.Router();

function fairPrice(level, creditsPerHour) {
    const bump = level === "Advanced" ? 1 : level === "Intermediate" ? 0.5 : 0;
    return Math.max(1, Math.round((creditsPerHour + bump) * 10) / 10);
}

router.get("/categories", async (_req, res) => {
    try {
        const stored = await Category.find().sort({ name: 1 });
        const names = stored.length
            ? stored.map((item) => item.name)
            : DEFAULT_CATEGORIES;
        res.json(names);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            level,
            creditsPerHour,
            estimatedHours,
            availableSlots,
            language
        } = req.body;

        const cleanTitle = cleanText(title, 120);

        if (!cleanTitle) {
            return res.status(400).json({
                message: "Skill title is required"
            });
        }

        if (level !== undefined && !LEVELS.includes(level)) {
            return res.status(400).json({ message: "Invalid skill level" });
        }

        const price = creditsPerHour === undefined ? 1 : Number(creditsPerHour);

        if (!Number.isFinite(price) || price <= 0 || price > 100) {
            return res.status(400).json({
                message: "Credits per hour must be greater than 0"
            });
        }

        const hours = estimatedHours === undefined ? 20 : Number(estimatedHours);

        if (!Number.isFinite(hours) || hours <= 0) {
            return res.status(400).json({
                message: "Estimated hours must be greater than 0"
            });
        }

        const skill = await Skill.create({
            title: cleanTitle,
            description: cleanText(description, 2000),
            category: cleanText(category, 80) || "Other",
            level,
            creditsPerHour: price,
            estimatedHours: hours,
            availableSlots: cleanText(availableSlots, 200) || undefined,
            language: cleanText(language, 60) || undefined,
            fairPriceSuggestion: fairPrice(level, price),
            mentor: req.userId
        });

        res.status(201).json({
            message: "Skill added successfully",
            skill
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/", async (req, res) => {
    try {
        const {
            search: rawSearch = "",
            category,
            level,
            language,
            minCredits,
            maxCredits
        } = req.query;

        const search = typeof rawSearch === "string" ? rawSearch : "";

        const query = {
            title: { $regex: escapeRegex(search), $options: "i" }
        };

        if (category && category !== "All") query.category = category;
        if (level && level !== "All") query.level = level;
        if (language && language !== "All") query.language = language;
        if (minCredits || maxCredits) {
            query.creditsPerHour = {};
            if (minCredits) query.creditsPerHour.$gte = Number(minCredits);
            if (maxCredits) query.creditsPerHour.$lte = Number(maxCredits);
        }

        const skills = await Skill.find(query)
            .populate(
                "mentor",
                "name email reputationScore trustScore verified availability"
            )
            .sort({ createdAt: -1 });

        const ratings = await Review.aggregate([
            { $group: { _id: "$reviewee", avg: { $avg: "$rating" } } }
        ]);
        const ratingByUser = new Map(
            ratings.map((item) => [String(item._id), item.avg])
        );

        // Listings whose mentor account was removed are hidden.
        const withRatings = skills
            .filter((skill) => skill.mentor)
            .map((skill) => ({
                ...skill.toObject(),
                mentorRating: Number(
                    (ratingByUser.get(String(skill.mentor._id)) || 0).toFixed(1)
                )
            }));

        res.json(withRatings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
