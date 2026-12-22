const express = require("express");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("skillCredits name");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const history = await Transaction.find({ user: req.userId }).sort({
            createdAt: -1
        });

        res.json({
            credits: user.skillCredits,
            history
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
