const express = require("express");
const User = require("../models/User");
const Skill = require("../models/Skill");
const authMiddleware = require("../middleware/authMiddleware");
const { LEARNING_PATHS } = require("../utils/categories");
const { escapeRegex } = require("../utils/validate");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const wanted = user.skillsWanted || [];

        const people = await User.find({
            _id: { $ne: req.userId },
            skillsOffered: {
                $in: wanted.length ? wanted : ["Python", "Guitar"]
            }
        })
            .select("name skillsOffered reputationScore")
            .limit(5);

        const skills = await Skill.find({
            mentor: { $ne: req.userId },
            ...(wanted.length
                ? {
                      title: {
                          $in: wanted.map((item) => new RegExp(escapeRegex(item), "i"))
                      }
                  }
                : {})
        })
            .populate("mentor", "name")
            .limit(6);

        const goal =
            wanted.some((item) => /python|sql|excel/i.test(item))
                ? "Data Analyst"
                : "Web Developer";

        res.json({
            people,
            skills,
            courses: skills,
            learningPath: LEARNING_PATHS[goal],
            goal
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
