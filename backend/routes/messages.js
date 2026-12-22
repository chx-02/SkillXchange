const express = require("express");
const Message = require("../models/Message");
const authMiddleware = require("../middleware/authMiddleware");
const { canAccessRoom } = require("../utils/rooms");

const router = express.Router();

router.get("/:room", authMiddleware, async (req, res) => {
    try {
        if (!(await canAccessRoom(req.userId, req.params.room))) {
            return res.status(403).json({ message: "No access to this chat room" });
        }

        const messages = await Message.find({ room: req.params.room })
            .sort({ createdAt: 1 })
            .limit(200);
        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
