const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

async function canEditTeam(req, res, next) {
    try {
        
        const teamId = new ObjectId(req.params.teamId);
        const team = await getDB().collection("teams").findOne(
            {_id: teamId},
            {projection: {
                ownerId: true,
                members: true,
                avatar: true,
                maxMembers: true,
                name: true
            }}
        );

        if (!team) return res.status(404).json({error: "Team not found"});
        
        const userId = req.session.userId;

        if (team.ownerId.toString() === userId) {
            req.team = team;
            return next();
        }

        const member = team.members.find(m => m.userId.toString() === userId);

        if (!member) {
            return res.status(403).json({error: "You are not a member of this team"});
        }

        if (member.role !== "admin") {
            return res.status(403).json({error: "You are not allowed to edit this team"});
        }

        req.team = team;
        next();

    } catch (e) {
        res.status(500).json({error: "Server error occurred while checking team permissions"});
    }
}

async function canDeleteTeam(req, res, next) {
    try {

        const teamId = new ObjectId(req.params.teamId);
        const team = await getDB().collection("teams").findOne(
            {_id: teamId},
            {projection: {
                ownerId: true,
                avatar: true
            }}
        );

        if (!team) return res.status(404).json({error: "Team not found"});
        
        const userId = req.session.userId;
        
        if (team.ownerId.toString() !== userId) {
            return res.status(403).json({error: "You are not allowed to delete this team"});
        }
        req.team = team;
        next();

    } catch (e) {
        res.status(500).json({error: "Server error occurred while checking team permissions"});
    }
}

module.exports = {canEditTeam, canDeleteTeam};
