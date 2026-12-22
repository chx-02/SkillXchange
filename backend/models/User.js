const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true
        },
        googleId: {
            type: String,
            default: ""
        },
        photo: {
            type: String,
            default: ""
        },
        bio: {
            type: String,
            default: ""
        },
        skillsOffered: {
            type: [String],
            default: []
        },
        skillsWanted: {
            type: [String],
            default: []
        },
        languages: {
            type: [String],
            default: []
        },
        location: {
            type: String,
            default: ""
        },
        availability: {
            type: String,
            default: ""
        },
        experienceLevel: {
            type: String,
            enum: ["Beginner", "Intermediate", "Advanced"],
            default: "Beginner"
        },
        skillCredits: {
            type: Number,
            default: 5
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },
        wishlist: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Skill"
            }
        ],
        badges: {
            type: [String],
            default: []
        },
        verified: {
            type: Boolean,
            default: false
        },
        emailVerified: {
            type: Boolean,
            default: false
        },
        suspended: {
            type: Boolean,
            default: false
        },
        trustScore: {
            type: Number,
            default: 50
        },
        reputationScore: {
            type: Number,
            default: 50
        },
        hoursTaught: {
            type: Number,
            default: 0
        },
        hoursLearned: {
            type: Number,
            default: 0
        },
        otp: {
            type: String,
            default: ""
        },
        otpExpires: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
