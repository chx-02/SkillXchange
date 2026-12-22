const mongoose = require("mongoose");

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isId(value) {
    return typeof value === "string" && mongoose.Types.ObjectId.isValid(value);
}

function isHttpUrl(value) {
    if (typeof value !== "string") return false;
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

function cleanText(value, max = 2000) {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

module.exports = { escapeRegex, isId, isHttpUrl, cleanText, validDate };
