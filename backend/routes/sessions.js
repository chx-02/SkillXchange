const express = require("express");
const Session = require("../models/Session");
const Skill = require("../models/Skill");
const User = require("../models/User");
const Progress = require("../models/Progress");
const Transaction = require("../models/Transaction");
const authMiddleware = require("../middleware/authMiddleware");
const { notify } = require("../utils/notify");
const { awardBadges } = require("../utils/badges");
const { recalculateScores } = require("../utils/scores");
const { isId, isHttpUrl, cleanText, validDate } = require("../utils/validate");

const router = express.Router();

function icsStamp(date) {
    return new Date(date).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

async function completeSession(sessionId) {
    // Atomically claim the transition so credits can only be paid out once.
    const session = await Session.findOneAndUpdate(
        { _id: sessionId, status: "confirmed" },
        { status: "completed" },
        { new: true }
    );

    if (!session) return null;

    const mentor = await User.findByIdAndUpdate(
        session.mentor,
        { $inc: { skillCredits: session.credits, hoursTaught: session.duration } },
        { new: true }
    );
    const learner = await User.findByIdAndUpdate(
        session.learner,
        { $inc: { hoursLearned: session.duration } },
        { new: true }
    );

    await Transaction.create({
        user: session.mentor,
        type: "earned",
        amount: session.credits,
        note: "Teaching session completed",
        session: session._id
    });

    let progress = await Progress.findOne({
        learner: session.learner,
        skill: session.skill
    });

    if (!progress) {
        progress = new Progress({
            learner: session.learner,
            skill: session.skill,
            completedHours: 0
        });
    }

    progress.completedHours += session.duration;

    if (progress.completedHours >= progress.totalHours && !progress.certificateIssued) {
        progress.certificateIssued = true;
        await notify(
            session.learner,
            "You earned a certificate after 20 verified hours!",
            "general"
        );
    }

    await progress.save();

    if (mentor) await awardBadges(mentor);
    if (learner) await awardBadges(learner);
    await recalculateScores(session.mentor);
    await recalculateScores(session.learner);

    await notify(
        session.learner,
        `Your ${session.credits}-credit session has been completed.`,
        "credit"
    );
    await notify(
        session.mentor,
        `You earned ${session.credits} Skill Credits from your completed session.`,
        "credit"
    );

    return session;
}

async function loadSession(req, res) {
    if (!isId(req.params.id)) {
        res.status(404).json({ message: "Session not found" });
        return null;
    }

    const session = await Session.findById(req.params.id);

    if (!session) {
        res.status(404).json({ message: "Session not found" });
        return null;
    }

    return session;
}

router.post("/", authMiddleware, async (req, res) => {
    try {
        const { skill, scheduledAt } = req.body;

        if (!isId(skill) || !scheduledAt) {
            return res.status(400).json({
                message: "Skill and scheduled time are required"
            });
        }

        const when = validDate(scheduledAt);

        if (!when || when.getTime() < Date.now()) {
            return res.status(400).json({
                message: "Choose a valid time in the future"
            });
        }

        const sessionDuration = req.body.duration === undefined ? 1 : Number(req.body.duration);

        if (!Number.isFinite(sessionDuration) || sessionDuration <= 0 || sessionDuration > 8) {
            return res.status(400).json({
                message: "Duration must be between 1 and 8 hours"
            });
        }

        const skillData = await Skill.findById(skill);

        if (!skillData) {
            return res.status(404).json({ message: "Skill not found" });
        }

        // The mentor always comes from the listing, never from the client.
        const mentor = String(skillData.mentor);

        if (mentor === req.userId) {
            return res.status(400).json({
                message: "You cannot book your own listing"
            });
        }

        const mentorUser = await User.findById(mentor).select("suspended");

        if (!mentorUser || mentorUser.suspended) {
            return res.status(400).json({ message: "This mentor is not available" });
        }

        const totalCredits = skillData.creditsPerHour * sessionDuration;

        // Atomic debit: fails if the balance is too low, so credits never go negative.
        const learner = await User.findOneAndUpdate(
            { _id: req.userId, skillCredits: { $gte: totalCredits } },
            { $inc: { skillCredits: -totalCredits } },
            { new: true }
        );

        if (!learner) {
            return res.status(400).json({
                message: `Not enough Skill Credits. You need ${totalCredits} credits.`
            });
        }

        let session;

        try {
            session = await Session.create({
                learner: req.userId,
                mentor,
                skill,
                scheduledAt: when,
                duration: sessionDuration,
                credits: totalCredits,
                status: "pending"
            });
        } catch (error) {
            await User.findByIdAndUpdate(req.userId, {
                $inc: { skillCredits: totalCredits }
            });
            throw error;
        }

        await Transaction.create({
            user: learner._id,
            type: "spent",
            amount: totalCredits,
            note: `Booked ${skillData.title}`,
            session: session._id
        });

        await notify(
            mentor,
            `You received a new session request for ${skillData.title}.`,
            "session"
        );

        res.status(201).json({
            message: "Session request sent",
            session
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/my", authMiddleware, async (req, res) => {
    try {
        const { status } = req.query;
        const filter = {
            $or: [{ learner: req.userId }, { mentor: req.userId }]
        };
        if (typeof status === "string" && status !== "all") filter.status = status;

        const sessions = await Session.find(filter)
            .populate("learner", "name email")
            .populate("mentor", "name email")
            .populate("skill", "title")
            .sort({ scheduledAt: 1 });

        res.json(sessions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/accept", authMiddleware, async (req, res) => {
    try {
        const session = await loadSession(req, res);
        if (!session) return;

        if (session.mentor.toString() !== req.userId) {
            return res.status(403).json({ message: "Only the mentor can accept" });
        }

        if (session.status !== "pending") {
            return res.status(400).json({
                message: `Only pending sessions can be accepted (this one is ${session.status})`
            });
        }

        await session.populate("skill", "title");

        session.status = "confirmed";
        session.meetingLink = `https://meet.jit.si/skillxchange-${session._id}`;
        await session.save();

        await notify(
            session.learner,
            `Your ${session.skill.title} session was accepted. Meeting link is ready.`,
            "session"
        );

        res.json({
            message: "Session accepted",
            session,
            calendar: `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:SkillXchange ${session.skill.title}\nDTSTART:${icsStamp(session.scheduledAt)}\nURL:${session.meetingLink}\nEND:VEVENT\nEND:VCALENDAR`
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/reject", authMiddleware, async (req, res) => {
    try {
        const existing = await loadSession(req, res);
        if (!existing) return;

        if (existing.mentor.toString() !== req.userId) {
            return res.status(403).json({ message: "Only the mentor can reject" });
        }

        // Atomic transition so the refund can only happen once.
        const session = await Session.findOneAndUpdate(
            { _id: existing._id, status: { $in: ["pending", "confirmed"] } },
            { status: "cancelled" },
            { new: true }
        );

        if (!session) {
            return res.status(400).json({
                message: `This session is already ${existing.status}`
            });
        }

        const learner = await User.findByIdAndUpdate(
            session.learner,
            { $inc: { skillCredits: session.credits } },
            { new: true }
        );

        await Transaction.create({
            user: session.learner,
            type: "refund",
            amount: session.credits,
            note: "Session rejected — credits refunded",
            session: session._id
        });

        if (learner) {
            await notify(session.learner, "Your session request was rejected. Credits were refunded.", "session");
        }

        res.json({ message: "Session rejected", session });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/reschedule", authMiddleware, async (req, res) => {
    try {
        const when = validDate(req.body.scheduledAt);

        if (!when || when.getTime() < Date.now()) {
            return res.status(400).json({
                message: "Choose a valid time in the future"
            });
        }

        const session = await loadSession(req, res);
        if (!session) return;

        const isParty =
            session.learner.toString() === req.userId ||
            session.mentor.toString() === req.userId;

        if (!isParty) {
            return res.status(403).json({ message: "Not allowed" });
        }

        if (!["pending", "confirmed"].includes(session.status)) {
            return res.status(400).json({
                message: `A ${session.status} session cannot be rescheduled`
            });
        }

        session.suggestedTime = when;
        session.scheduledAt = when;
        session.status = "pending";
        session.meetingLink = "";
        session.learnerConfirmed = false;
        session.mentorConfirmed = false;
        session.reminderSent = false;
        await session.save();

        const other =
            session.learner.toString() === req.userId
                ? session.mentor
                : session.learner;

        await notify(other, "A new time was suggested for your session.", "session");

        res.json({ message: "New time suggested", session });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/notes", authMiddleware, async (req, res) => {
    try {
        const title = cleanText(req.body.title, 200);
        const url = cleanText(req.body.url, 2000);

        const session = await loadSession(req, res);
        if (!session) return;

        if (session.mentor.toString() !== req.userId) {
            return res.status(403).json({
                message: "Only the mentor can add session notes"
            });
        }

        if (!title || !isHttpUrl(url)) {
            return res.status(400).json({
                message: "A title and a valid http(s) link are required"
            });
        }

        session.notes.push({ title, url });
        await session.save();

        await notify(
            session.learner,
            `New session resource added: ${title}`,
            "session"
        );

        res.json({ message: "Note added", session });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/confirm", authMiddleware, async (req, res) => {
    try {
        const session = await loadSession(req, res);
        if (!session) return;

        const isLearner = session.learner.toString() === req.userId;
        const isMentor = session.mentor.toString() === req.userId;

        if (!isLearner && !isMentor) {
            return res.status(403).json({ message: "Not a session participant" });
        }

        if (session.status !== "confirmed") {
            return res.status(400).json({
                message: "Only accepted sessions can be confirmed"
            });
        }

        if (new Date(session.scheduledAt) > new Date()) {
            return res.status(400).json({
                message: "You can confirm attendance once the session time has arrived"
            });
        }

        if (isLearner) session.learnerConfirmed = true;
        else session.mentorConfirmed = true;

        await session.save();

        if (session.learnerConfirmed && session.mentorConfirmed) {
            await completeSession(session._id);
        }

        const fresh = await Session.findById(session._id);

        res.json({ message: "Attendance confirmed", session: fresh });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.patch("/:id/complete", authMiddleware, async (req, res) => {
    try {
        const session = await loadSession(req, res);
        if (!session) return;

        if (session.mentor.toString() !== req.userId) {
            return res.status(403).json({
                message: "Only the mentor can complete this session"
            });
        }

        if (session.status !== "confirmed") {
            return res.status(400).json({
                message: "Only accepted sessions can be completed"
            });
        }

        if (new Date(session.scheduledAt) > new Date()) {
            return res.status(400).json({
                message: "This session has not taken place yet"
            });
        }

        session.mentorConfirmed = true;
        session.learnerConfirmed = true;
        await session.save();

        await completeSession(session._id);

        const fresh = await Session.findById(session._id);
        const mentor = await User.findById(session.mentor).select("skillCredits");

        res.json({
            message: "Session completed and credits awarded",
            earnedCredits: session.credits,
            totalCredits: mentor?.skillCredits,
            session: fresh
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/reminders", authMiddleware, async (req, res) => {
    try {
        const soon = new Date(Date.now() + 60 * 60 * 1000);
        const sessions = await Session.find({
            status: "confirmed",
            reminderSent: { $ne: true },
            $or: [{ learner: req.userId }, { mentor: req.userId }],
            scheduledAt: { $gte: new Date(), $lte: soon }
        }).populate("skill", "title");

        for (const session of sessions) {
            await notify(
                session.learner,
                `Reminder: ${session.skill?.title || "Your session"} starts soon.`,
                "session"
            );
            await notify(
                session.mentor,
                `Reminder: ${session.skill?.title || "Your session"} starts soon.`,
                "session"
            );
            session.reminderSent = true;
            await session.save();
        }

        res.json({ sent: sessions.length });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
