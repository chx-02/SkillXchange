const express = require("express");
const Review = require("../models/Review");
const Session = require("../models/Session");
const authMiddleware = require("../middleware/authMiddleware");
const { notify } = require("../utils/notify");
const { recalculateScores } = require("../utils/scores");
const { isId, cleanText } = require("../utils/validate");

const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            sessionId,
            rating,
            comment,
            communication,
            knowledge,
            punctuality
        } = req.body;

        if (!isId(sessionId) || !rating) {
            return res.status(400).json({
                message: "Session and rating are required"
            });
        }

        const scores = [rating, communication ?? rating, knowledge ?? rating, punctuality ?? rating].map(Number);

        if (scores.some((value) => !Number.isInteger(value) || value < 1 || value > 5)) {
            return res.status(400).json({
                message: "Ratings must be whole numbers from 1 to 5"
            });
        }

        const session = await Session.findById(sessionId).populate(
            "skill",
            "title"
        );

        if (!session) {
            return res.status(404).json({ message: "Session not found" });
        }

        if (session.status !== "completed") {
            return res.status(400).json({
                message: "Only completed sessions can be reviewed"
            });
        }

        if (session.learner.toString() !== req.userId) {
            return res.status(403).json({
                message: "Only the learner can review this session"
            });
        }

        const existingReview = await Review.findOne({ session: sessionId });

        if (existingReview) {
            return res.status(400).json({
                message: "This session has already been reviewed"
            });
        }

        const review = await Review.create({
            session: sessionId,
            reviewer: req.userId,
            reviewee: session.mentor,
            rating: scores[0],
            communication: scores[1],
            knowledge: scores[2],
            punctuality: scores[3],
            comment: cleanText(comment, 1000)
        });

        await notify(
            session.mentor,
            `You received a ${scores[0]}-star review for your ${session.skill?.title || "recent"} session.`,
            "review"
        );

        await recalculateScores(session.mentor);

        res.status(201).json({
            message: "Review submitted successfully",
            review
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/user/:userId", async (req, res) => {
    try {
        if (!isId(req.params.userId)) {
            return res.json([]);
        }

        const reviews = await Review.find({
            reviewee: req.params.userId
        })
            .populate("reviewer", "name")
            .sort({ createdAt: -1 });

        res.json(reviews);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/vote", authMiddleware, async (req, res) => {
    try {
        const { helpful } = req.body;

        if (!isId(req.params.id)) {
            return res.status(404).json({ message: "Review not found" });
        }

        const review = await Review.findByIdAndUpdate(
            req.params.id,
            { $inc: helpful ? { helpfulVotes: 1 } : { notHelpfulVotes: 1 } },
            { new: true }
        );

        if (!review) {
            return res.status(404).json({ message: "Review not found" });
        }

        res.json(review);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
