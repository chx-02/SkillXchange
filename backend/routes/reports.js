const express = require("express");
const Report = require("../models/Report");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { isId, cleanText } = require("../utils/validate");

const REASONS = Report.schema.path("reason").enumValues;

const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {
    try {
        const { reportedUser, reason, details } = req.body;

        if (!isId(reportedUser) || !reason) {
            return res.status(400).json({
                message: "Reported user and reason are required"
            });
        }

        if (!REASONS.includes(reason)) {
            return res.status(400).json({
                message: `Reason must be one of: ${REASONS.join(", ")}`
            });
        }

        if (reportedUser === req.userId) {
            return res.status(400).json({ message: "You cannot report yourself" });
        }

        if (!(await User.exists({ _id: reportedUser }))) {
            return res.status(404).json({ message: "User not found" });
        }

        const report = await Report.create({
            reporter: req.userId,
            reportedUser,
            reason,
            details: cleanText(details, 1000)
        });

        res.status(201).json({
            message: "Report submitted",
            report
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
