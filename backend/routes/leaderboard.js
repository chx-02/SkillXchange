const express = require("express");
const User = require("../models/User");
const Session = require("../models/Session");
const Review = require("../models/Review");

const router = express.Router();

router.get("/", async (_req, res) => {
    try {
        const topCredits = await User.find()
            .select("name skillCredits badges")
            .sort({ skillCredits: -1 })
            .limit(10);

        const topMentors = await Session.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: "$mentor", sessions: { $sum: 1 } } },
            { $sort: { sessions: -1 } },
            { $limit: 10 }
        ]);
        await User.populate(topMentors, { path: "_id", select: "name" });

        const topLearners = await Session.aggregate([
            { $match: { status: "completed" } },
            { $group: { _id: "$learner", sessions: { $sum: 1 } } },
            { $sort: { sessions: -1 } },
            { $limit: 10 }
        ]);
        await User.populate(topLearners, { path: "_id", select: "name" });

        const ratings = await Review.aggregate([
            { $group: { _id: "$reviewee", avg: { $avg: "$rating" }, n: { $sum: 1 } } },
            { $sort: { avg: -1 } },
            { $limit: 10 }
        ]);
        await User.populate(ratings, { path: "_id", select: "name" });

        const existing = (rows) => rows.filter((row) => row._id);

        res.json({
            topMentors: existing(topMentors),
            topLearners: existing(topLearners),
            highestCredits: topCredits,
            mostSessions: existing(topMentors),
            highestRating: existing(ratings)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
