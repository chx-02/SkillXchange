const express = require("express");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Session = require("../models/Session");
const Transaction = require("../models/Transaction");
const Report = require("../models/Report");
const Category = require("../models/Category");
const Review = require("../models/Review");
const authMiddleware = require("../middleware/authMiddleware");
const { notify } = require("../utils/notify");
const { recalculateScores } = require("../utils/scores");
const { DEFAULT_CATEGORIES } = require("../utils/categories");
const { isId, cleanText } = require("../utils/validate");

const PROTECTED = "Admin accounts cannot be changed from here";

const router = express.Router();

const adminOnly = async (req, res, next) => {
    try {
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (user.role !== "admin") {
            return res.status(403).json({ message: "Admin access required" });
        }

        next();
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

router.get("/users", authMiddleware, adminOnly, async (_req, res) => {
    try {
        const users = await User.find()
            .select("-password -otp")
            .sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/skills", authMiddleware, adminOnly, async (_req, res) => {
    try {
        const skills = await Skill.find()
            .populate("mentor", "name email")
            .sort({ createdAt: -1 });
        res.json(skills);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/stats", authMiddleware, adminOnly, async (_req, res) => {
    try {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);

        const userCount = await User.countDocuments();
        const skillCount = await Skill.countDocuments();
        const sessionsToday = await Session.countDocuments({
            scheduledAt: { $gte: start, $lte: end }
        });
        const creditsExchanged = await Transaction.aggregate([
            { $match: { type: "earned" } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        const openReports = await Report.countDocuments({ status: "open" });
        const popular = await Skill.aggregate([
            { $group: { _id: "$title", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);
        const topMentors = await Session.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: "$mentor", sessions: { $sum: 1 } } },
            { $sort: { sessions: -1 } },
            { $limit: 5 }
        ]);
        await User.populate(topMentors, { path: "_id", select: "name" });

        res.json({
            users: userCount,
            skills: skillCount,
            sessionsToday,
            creditsExchanged: creditsExchanged[0]?.total || 0,
            openReports,
            popularSkills: popular,
            topMentors
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/analytics", authMiddleware, adminOnly, async (_req, res) => {
    try {
        const skillsByCategory = await Skill.aggregate([
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);
        const monthlyUsers = await User.aggregate([
            {
                $group: {
                    _id: {
                        $dateToString: { format: "%Y-%m", date: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);
        const completed = await Session.countDocuments({ status: "completed" });
        const totalSessions = await Session.countDocuments();
        const creditsEarned = await Transaction.aggregate([
            { $match: { type: "earned" } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);

        res.json({
            skillsByCategory,
            monthlyUsers,
            completionRate: totalSessions
                ? Math.round((completed / totalSessions) * 100)
                : 0,
            creditsEarned: creditsEarned[0]?.total || 0,
            mostLearned: await Skill.aggregate([
                { $group: { _id: "$title", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 6 }
            ])
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/users/:id/verify", authMiddleware, adminOnly, async (req, res) => {
    try {
        const user = isId(req.params.id) ? await User.findById(req.params.id) : null;
        if (!user) return res.status(404).json({ message: "User not found" });
        user.verified = true;
        await user.save();
        await recalculateScores(user._id);
        await notify(user._id, "Your profile was verified by an admin.", "general");
        res.json({ message: "User verified", user });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/users/:id/suspend", authMiddleware, adminOnly, async (req, res) => {
    try {
        const user = isId(req.params.id) ? await User.findById(req.params.id) : null;
        if (!user) return res.status(404).json({ message: "User not found" });
        if (user.role === "admin") return res.status(400).json({ message: PROTECTED });
        user.suspended = !user.suspended;
        await user.save();
        res.json({
            message: user.suspended ? "User suspended" : "User unsuspended",
            user
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.delete("/users/:id", authMiddleware, adminOnly, async (req, res) => {
    try {
        const user = isId(req.params.id) ? await User.findById(req.params.id) : null;
        if (!user) return res.status(404).json({ message: "User not found" });
        if (user.role === "admin") return res.status(400).json({ message: PROTECTED });

        await user.deleteOne();
        res.json({ message: "Account removed" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/categories", authMiddleware, adminOnly, async (_req, res) => {
    try {
        let categories = await Category.find().sort({ name: 1 });
        if (!categories.length) {
            await Category.insertMany(
                DEFAULT_CATEGORIES.map((name) => ({ name }))
            );
            categories = await Category.find().sort({ name: 1 });
        }
        res.json(categories);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/categories", authMiddleware, adminOnly, async (req, res) => {
    try {
        const name = cleanText(req.body.name, 80);

        if (!name) {
            return res.status(400).json({ message: "Category name is required" });
        }

        const category = await Category.create({ name });
        res.status(201).json(category);
    } catch (error) {
        console.error(error);
        res.status(400).json({ message: "Category already exists or invalid" });
    }
});

router.patch("/categories/:id", authMiddleware, adminOnly, async (req, res) => {
    try {
        const name = cleanText(req.body.name, 80);

        if (!name || !isId(req.params.id)) {
            return res.status(400).json({ message: "A valid category name is required" });
        }

        const category = await Category.findByIdAndUpdate(
            req.params.id,
            { name },
            { new: true }
        );

        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        res.json(category);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.delete("/categories/:id", authMiddleware, adminOnly, async (req, res) => {
    try {
        if (!isId(req.params.id) || !(await Category.findByIdAndDelete(req.params.id))) {
            return res.status(404).json({ message: "Category not found" });
        }

        res.json({ message: "Category removed" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/reports", authMiddleware, adminOnly, async (_req, res) => {
    try {
        const reports = await Report.find()
            .populate("reporter", "name email")
            .populate("reportedUser", "name email")
            .sort({ createdAt: -1 });
        res.json(reports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/reports/:id", authMiddleware, adminOnly, async (req, res) => {
    try {
        const { action } = req.body;
        const report = isId(req.params.id) ? await Report.findById(req.params.id) : null;

        if (!report) {
            return res.status(404).json({ message: "Report not found" });
        }

        const user = await User.findById(report.reportedUser);

        if (!user && action !== "dismiss") {
            return res.status(404).json({ message: "The reported user no longer exists" });
        }

        if (user?.role === "admin" && ["suspend", "remove"].includes(action)) {
            return res.status(400).json({ message: PROTECTED });
        }

        if (action === "warn") {
            report.status = "warned";
            await notify(user._id, "An admin issued a warning on your account.", "general");
        } else if (action === "suspend") {
            report.status = "suspended";
            user.suspended = true;
            await user.save();
        } else if (action === "remove") {
            report.status = "removed";
            await User.findByIdAndDelete(user._id);
        } else {
            report.status = "dismissed";
        }

        await report.save();
        res.json(report);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/reviews", authMiddleware, adminOnly, async (_req, res) => {
    try {
        const reviews = await Review.find()
            .populate("reviewer", "name")
            .populate("reviewee", "name")
            .sort({ createdAt: -1 });
        res.json(reviews);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
