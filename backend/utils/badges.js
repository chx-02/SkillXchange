const Session = require("../models/Session");
const { notify } = require("./notify");

async function awardBadges(user) {
    const taught = await Session.countDocuments({
        mentor: user._id,
        status: "completed"
    });
    const learned = await Session.countDocuments({
        learner: user._id,
        status: "completed"
    });

    const earned = new Set(user.badges || []);

    const newBadges = [];

    const maybeAward = (badge) => {
        if (!earned.has(badge)) {
            earned.add(badge);
            newBadges.push(badge);
        }
    };

    if (taught >= 1) maybeAward("First Teacher");
    if (taught >= 10) maybeAward("Top Mentor");
    if ((user.hoursTaught || 0) >= 100) maybeAward("100 Hours Taught");
    if (learned >= 3) maybeAward("Fast Learner");
    if (taught + learned >= 5) maybeAward("Community Helper");

    user.badges = Array.from(earned);
    await user.save();

    for (const badge of newBadges) {
        await notify(user._id, `You earned the ${badge} badge!`, "general");
    }
}

module.exports = { awardBadges };
