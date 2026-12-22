const mongoose = require("mongoose");

const skillSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        category: {
            type: String,
            default: "Other"
        },
        level: {
            type: String,
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Beginner"
        },
        estimatedHours: {
            type: Number,
            default: 20
        },
        availableSlots: {
            type: String,
            default: "Weekends"
        },
        language: {
            type: String,
            default: "English"
        },
        creditsPerHour: {
            type: Number,
            default: 1
        },
        fairPriceSuggestion: {
            type: Number,
            default: 1
        },
        mentor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Skill", skillSchema);
