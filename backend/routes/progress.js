const express = require("express");
const Progress = require("../models/Progress");
const Skill = require("../models/Skill");
const authMiddleware = require("../middleware/authMiddleware");
const { isId } = require("../utils/validate");

const router = express.Router();

// GET MY PROGRESS
router.get("/", authMiddleware, async (req, res) => {
    try {
        const progress = await Progress.find({
            learner: req.userId
        })
            .populate("skill", "title category level")
            .sort({ createdAt: -1 });

        res.json(progress);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});


// CREATE PROGRESS FOR A SKILL
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { skill } = req.body;

        if (!isId(skill) || !(await Skill.exists({ _id: skill }))) {
            return res.status(400).json({
                message: "A valid skill is required"
            });
        }

        const existingProgress = await Progress.findOne({
            learner: req.userId,
            skill
        });

        if (existingProgress) {
            return res.status(400).json({
                message: "Progress already exists for this skill"
            });
        }

        const progress = await Progress.create({
            learner: req.userId,
            skill
        });

        res.status(201).json({
            message: "Progress created successfully",
            progress
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});


// Hours are only ever added by completed sessions, so learners cannot edit them.
router.patch("/:id", authMiddleware, (_req, res) => {
    res.status(403).json({
        message: "Hours are updated automatically from completed sessions"
    });
});

module.exports = router;
