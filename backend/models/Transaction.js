const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        type: {
            type: String,
            enum: ["earned", "spent", "refund", "bonus"],
            required: true
        },
        amount: {
            type: Number,
            required: true
        },
        note: {
            type: String,
            default: ""
        },
        session: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Session"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
