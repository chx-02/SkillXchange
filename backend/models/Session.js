const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
    {
        learner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        mentor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        skill: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Skill",
            required: true
        },
        scheduledAt: {
            type: Date,
            required: true
        },
        duration: {
            type: Number,
            default: 1
        },
        credits: {
            type: Number,
            required: true
        },
        status: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "completed",
                "cancelled"
            ],
            default: "pending"
        },
        meetingLink: {
            type: String,
            default: ""
        },
        suggestedTime: {
            type: Date
        },
        notes: [
            {
                title: String,
                url: String,
                createdAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],
        learnerConfirmed: {
            type: Boolean,
            default: false
        },
        mentorConfirmed: {
            type: Boolean,
            default: false
        },
        reminderSent: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Session", sessionSchema);
