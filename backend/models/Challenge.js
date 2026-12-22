const mongoose = require("mongoose");

const challengeSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true
        },
        theme: {
            type: String,
            default: ""
        },
        description: {
            type: String,
            default: ""
        },
        bonusCredits: {
            type: Number,
            default: 2
        },
        participants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        winner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },
        active: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Challenge", challengeSchema);
