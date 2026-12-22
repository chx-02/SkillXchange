const mongoose = require("mongoose");

const replySchema = new mongoose.Schema(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        body: {
            type: String,
            required: true
        },
        votes: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

const forumPostSchema = new mongoose.Schema(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        title: {
            type: String,
            required: true
        },
        body: {
            type: String,
            required: true
        },
        votes: {
            type: Number,
            default: 0
        },
        replies: [replySchema]
    },
    { timestamps: true }
);

module.exports = mongoose.model("ForumPost", forumPostSchema);
