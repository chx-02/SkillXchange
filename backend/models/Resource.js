const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true
        },
        kind: {
            type: String,
            enum: ["PDF", "notes", "video", "article", "template", "other"],
            default: "article"
        },
        url: {
            type: String,
            required: true
        },
        skill: {
            type: String,
            default: ""
        },
        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Resource", resourceSchema);
