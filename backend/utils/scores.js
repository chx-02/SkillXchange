const Review = require("../models/Review");
const Session = require("../models/Session");
const Report = require("../models/Report");

async function recalculateScores(userId) {
    const User = require("../models/User");
    const user = await User.findById(userId);

    if (!user) return;

    const reviews = await Review.find({ reviewee: userId });
    const completed = await Session.countDocuments({
        mentor: userId,
        status: "completed"
    });
    const cancelled = await Session.countDocuments({
        $or: [{ mentor: userId }, { learner: userId }],
        status: "cancelled"
    });
    const reports = await Report.countDocuments({
        reportedUser: userId,
        status: { $ne: "dismissed" }
    });

    const avgRating = reviews.length
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
        : 3;

    let reputation = Math.round(
        avgRating * 12 +
        Math.min(completed, 20) * 1.5 -
        cancelled * 3
    );
    reputation = Math.max(0, Math.min(100, reputation));

    let trust = 40;
    if (user.verified) trust += 25;
    trust += Math.min(completed, 15) * 2;
    trust -= cancelled * 4;
    trust -= reports * 10;
    trust = Math.max(0, Math.min(100, trust));
    if (!user.verified && trust > 80) trust = 80;

    user.reputationScore = reputation;
    user.trustScore = trust;
    await user.save();

    return { reputation, trust };
}

module.exports = { recalculateScores };
