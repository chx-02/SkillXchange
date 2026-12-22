const express = require("express");
const ForumPost = require("../models/ForumPost");
const Challenge = require("../models/Challenge");
const Event = require("../models/Event");
const Resource = require("../models/Resource");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const authMiddleware = require("../middleware/authMiddleware");
const Session = require("../models/Session");
const { notify } = require("../utils/notify");
const { isId, isHttpUrl, cleanText } = require("../utils/validate");

function notFound(res, what) {
    return res.status(404).json({ message: `${what} not found` });
}

const router = express.Router();

router.get("/forum", async (_req, res) => {
    try {
        const posts = await ForumPost.find()
            .populate("author", "name")
            .populate("replies.author", "name")
            .sort({ createdAt: -1 });
        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/forum", authMiddleware, async (req, res) => {
    try {
        const title = cleanText(req.body.title, 200);
        const body = cleanText(req.body.body, 5000);

        if (!title || !body) {
            return res.status(400).json({ message: "Title and body are required" });
        }

        const post = await ForumPost.create({
            author: req.userId,
            title,
            body
        });
        res.status(201).json(post);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/forum/:id/reply", authMiddleware, async (req, res) => {
    try {
        const body = cleanText(req.body.body, 5000);

        if (!body) {
            return res.status(400).json({ message: "Reply cannot be empty" });
        }

        const post = isId(req.params.id) && (await ForumPost.findById(req.params.id));

        if (!post) return notFound(res, "Post");

        post.replies.push({ author: req.userId, body });
        await post.save();
        res.json(post);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/forum/:id/vote", authMiddleware, async (req, res) => {
    try {
        const post = isId(req.params.id)
            ? await ForumPost.findByIdAndUpdate(
                  req.params.id,
                  { $inc: { votes: req.body.down ? -1 : 1 } },
                  { new: true }
              )
            : null;

        if (!post) return notFound(res, "Post");
        res.json(post);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/challenges", async (_req, res) => {
    try {
        let challenges = await Challenge.find().sort({ createdAt: -1 });
        if (!challenges.length) {
            await Challenge.create({
                title: "Teach something new this week",
                theme: "First Teacher",
                description: "Complete one teaching session to earn bonus credits.",
                bonusCredits: 2
            });
            challenges = await Challenge.find().sort({ createdAt: -1 });
        }
        res.json(challenges);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/challenges/:id/join", authMiddleware, async (req, res) => {
    try {
        const challenge = isId(req.params.id)
            ? await Challenge.findById(req.params.id)
            : null;

        if (!challenge) return notFound(res, "Challenge");

        if (!challenge.active) {
            return res.status(400).json({ message: "Challenge already closed" });
        }

        if (!challenge.participants.some((id) => id.toString() === req.userId)) {
            challenge.participants.push(req.userId);
            await challenge.save();
        }
        res.json({ ...challenge.toObject(), message: "Joined" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/challenges/:id/win", authMiddleware, async (req, res) => {
    try {
        const existing = isId(req.params.id)
            ? await Challenge.findById(req.params.id)
            : null;

        if (!existing) return notFound(res, "Challenge");

        if (!existing.active) {
            return res.status(400).json({ message: "Challenge already closed" });
        }

        if (!existing.participants.some((id) => id.toString() === req.userId)) {
            return res.status(403).json({ message: "Join the challenge first" });
        }

        // The bonus is for actually teaching: one completed session as a mentor.
        const taught = await Session.exists({
            mentor: req.userId,
            status: "completed",
            updatedAt: { $gte: existing.createdAt }
        });

        if (!taught) {
            return res.status(400).json({
                message: "Complete a teaching session to claim this bonus"
            });
        }

        // Atomically close the challenge so only one claim can succeed.
        const challenge = await Challenge.findOneAndUpdate(
            { _id: existing._id, active: true },
            { winner: req.userId, active: false },
            { new: true }
        );

        if (!challenge) {
            return res.status(400).json({ message: "Challenge already closed" });
        }

        await User.findByIdAndUpdate(req.userId, {
            $inc: { skillCredits: challenge.bonusCredits }
        });

        await Transaction.create({
            user: req.userId,
            type: "bonus",
            amount: challenge.bonusCredits,
            note: `Won challenge: ${challenge.title}`
        });

        await notify(
            req.userId,
            `You won ${challenge.title} and earned ${challenge.bonusCredits} bonus credits.`,
            "credit"
        );

        res.json({ message: "Challenge completed", challenge });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/events", async (_req, res) => {
    try {
        let events = await Event.find().sort({ scheduledAt: 1 });
        if (!events.length) {
            await Event.insertMany([
                {
                    title: "Weekend Coding Contest",
                    type: "coding contest",
                    description: "Solve beginner challenges with peers.",
                    scheduledAt: new Date(Date.now() + 3 * 86400000)
                },
                {
                    title: "Community Music Jam",
                    type: "music jam",
                    description: "Share a song and get feedback.",
                    scheduledAt: new Date(Date.now() + 7 * 86400000)
                }
            ]);
            events = await Event.find().sort({ scheduledAt: 1 });
        }
        res.json(events);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/events/:id/register", authMiddleware, async (req, res) => {
    try {
        const event = isId(req.params.id)
            ? await Event.findById(req.params.id)
            : null;

        if (!event) return notFound(res, "Event");

        if (!event.attendees.some((id) => id.toString() === req.userId)) {
            event.attendees.push(req.userId);
            await event.save();
        }
        res.json(event);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/resources", async (_req, res) => {
    try {
        const resources = await Resource.find()
            .populate("addedBy", "name")
            .sort({ createdAt: -1 });
        res.json(resources);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/resources", authMiddleware, async (req, res) => {
    try {
        const title = cleanText(req.body.title, 200);
        const url = cleanText(req.body.url, 2000);

        if (!title || !isHttpUrl(url)) {
            return res.status(400).json({
                message: "A title and a valid http(s) link are required"
            });
        }

        const kinds = Resource.schema.path("kind").enumValues;

        const resource = await Resource.create({
            title,
            url,
            kind: kinds.includes(req.body.kind) ? req.body.kind : "other",
            skill: cleanText(req.body.skill, 100),
            addedBy: req.userId
        });
        res.status(201).json(resource);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
