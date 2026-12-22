const Session = require("../models/Session");
const { isId } = require("./validate");

const COMMUNITY_ROOM = "skillxchange-demo";

async function canAccessRoom(userId, room) {
    if (room === COMMUNITY_ROOM) return true;
    if (typeof room !== "string") return false;

    const match = room.match(/^skillxchange-([0-9a-fA-F]{24})$/);
    if (!match || !isId(match[1])) return false;

    const session = await Session.findOne({
        _id: match[1],
        $or: [{ learner: userId }, { mentor: userId }]
    }).select("_id");

    return Boolean(session);
}

module.exports = { canAccessRoom, COMMUNITY_ROOM };
