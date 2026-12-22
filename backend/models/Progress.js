const mongoose = require("mongoose");

const progressSchema = new mongoose.Schema(
    {
        learner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        skill: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Skill",
            required: true
        },

        completedHours: {
            type: Number,
            default: 0
        },

        totalHours: {
            type: Number,
            default: 20
        },

        certificateIssued: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Progress",
    progressSchema
);