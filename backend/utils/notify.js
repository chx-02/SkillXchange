const Notification = require("../models/Notification");

async function notify(userId, message, type = "general") {
    if (!userId || !message) return;

    await Notification.create({
        user: userId,
        message,
        type
    });
}

module.exports = { notify };
