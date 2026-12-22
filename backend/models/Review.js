const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        session: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session",
            required: true,
            unique: true
        },
        reviewer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        reviewee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },
        communication: {
            type: Number,
            default: 5,
            min: 1,
            max: 5
        },
        knowledge: {
            type: Number,
            default: 5,
            min: 1,
            max: 5
        },
        punctuality: {
            type: Number,
            default: 5,
            min: 1,
            max: 5
        },
        comment: {
            type: String,
            default: ""
        },
        helpfulVotes: {
            type: Number,
            default: 0
        },
        notHelpfulVotes: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Review", reviewSchema);
