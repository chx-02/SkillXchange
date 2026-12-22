const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
    {
        reporter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        reportedUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        reason: {
            type: String,
            enum: [
                "Spam",
                "Fake Mentor",
                "Inappropriate Content",
                "Missed Session",
                "Abuse"
            ],
            required: true
        },
        details: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["open", "warned", "suspended", "removed", "dismissed"],
            default: "open"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Report", reportSchema);
