require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const bcrypt = require('bcryptjs');
const {connectDB, getDB} = require('./config/db');
const {ObjectId} = require('mongodb');
const cors = require("cors");
const multer = require("multer");
const crypto = require("crypto");
const path = require('path');
const {UAParser} = require("ua-parser-js");
const app = express();
const PORT = process.env.PORT;
const requireAuth = require("./middleware/authentication");
const {ensureCsrfToken, verifyCsrfToken} = require("./middleware/csrf");
const {canEditTeam, canDeleteTeam} = require("./middleware/authorization");
const deleteFile = require("./util/files");
const nodemailer = require("nodemailer");
const {notifyUser, notifyMany} = require("./util/notifications");


app.use(cors({
    origin: "http://localhost:3000",
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-CSRF-Token']
}));

const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "images/"); 
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = crypto.randomUUID();
        const ext = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});

const fileFilter = (req, file, cb) => {
    const mimetypes = ["image/jpeg", "image/jpg", "image/png"];
  
    if (mimetypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file format"), false);
    }
};


app.use(express.json());

app.use("/images", express.static(path.join(__dirname, "images")));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    name: 'devconnect.sid',
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI,
        dbName: process.env.DB_NAME,
        collectionName: 'sessions',
    }),
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24, 
    }
}));


app.use(ensureCsrfToken);
app.use(verifyCsrfToken);

const upload = multer({storage: storage, fileFilter: fileFilter});

const uploadAvatar = (req, res, next) => {
    upload.single("avatar")(req, res, (err) => {
        if (err) return res.status(422).json({error: err.message});
        next();
    });
};

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});


app.post("/register", async (req, res) => {
    try {
        const {username, email, password, confirmPassword} = req.body;

        if (!username || username.trim().length === 0) {
            return res.status(422).json({error: 'Username is required'});
        }

        if (!emailPattern.test(email)) {
            return res.status(422).json({error: "Invalid email format"});
        }

        if (!passwordPattern.test(password)) {
            return res.status(422).json({error: "Invalid password. It must be at least 8 chars long and must contain lowercase, uppercase character and a digit"});
        }

        if (password !== confirmPassword) {
            return res.status(422).json({error: "Passwords must match"});
        }
        const normalizedEmail = email.trim().toLowerCase();
        const users = getDB().collection('users');
        const existingUser = await users.findOne({email: normalizedEmail});

        if (existingUser) {
            return res.status(400).json({error: 'Email already in use'});
        } 

        const hashed = await bcrypt.hash(password, 12);
        await users.insertOne({ 
            username: username.trim(),
            email: normalizedEmail, 
            password: hashed,
            profile: {
                bio: "",
                avatar: null,
                github: "",
                linkedin: ""
            },
            settings: {
                notifications: {
                    messagesAndMentions: true,
                    projectsAndTeams: true,
                    tasks: true,
                    deliveryPreference: "in-app",
                    doNotDisturb: false
                },
                privacy: {
                    incognito: false,
                    profileViewedBy: "everyone",
                    emailVisibleBy: "everyone",
                    onlineStatus: true,
                    messagedBy: "everyone",
                    isInvitable: true
                }
            },
            skills: [],
            createdAt: new Date(),
            updatedAt: new Date()
        });

        return res.status(201).json({message: 'Registered successfully'});
    } catch (e) {
        return res.status(500).json({error: e.message || "Server error"});
    }
});

app.post("/login", async (req, res) => {
    try {
        const {email, password} = req.body;

        if (!emailPattern.test(email)) {
            return res.status(422).json({error: "Invalid email format"});
        }
        if (!passwordPattern.test(password)) {
            return res.status(422).json({error: "Invalid password. It must be at least 8 chars long and must contain lowercase, uppercase character and a digit"});
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await getDB().collection('users').findOne({email: normalizedEmail});

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({error: 'Invalid credentials'});
        }
        req.session.userId = user._id.toString();
        const parser = new UAParser(req.headers['user-agent']);
        const result = parser.getResult();

        await getDB().collection('userSessions').insertOne({
            userId: user._id,
            sessionId: req.sessionID,
            browser: result.browser.name,
            browserVersion: result.browser.version,
            os: result.os.name,
            osVersion: result.os.version,
            device: result.device.type || 'Desktop',
            ip: req.ip,
            createdAt: new Date(),
            lastActiveAt: new Date()
        });

        if (user.passResetToken && user.passResetExpires) {
            await getDB().collection("users").updateOne(
                {_id: user._id}, {
                    $unset: {
                        passResetToken: "",
                        passResetExpires: "",
                    },
                }
            );
        }

        return res.status(200).json({message: 'Logged in successfully', user: {username: user.username, email: user.email, _id: user._id.toString()}});
        
    } catch (e) {
        return res.status(500).json({error: e.message || "Server error"});
    }
});

app.post('/logout', (req, res) => {
    req.session.destroy(err => {
      if (err) {
        return res.status(500).json({error: 'Failed to log out'});
      }
      res.clearCookie('devconnect.sid');
      return res.json({message: 'Logged out'});
    });
});

app.get('/me', async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(200).json({user: null, csrfToken: req.session.csrfToken});
        }

        const user = await getDB().collection('users').findOne(
            {_id: new ObjectId(req.session.userId)},
            {projection: {password: false}}
        );

        if (!user) {
            delete req.session.userId;
            return res.status(200).json({user: null, csrfToken: req.session.csrfToken});
        }

        return res.status(200).json({user, csrfToken: req.session.csrfToken});
    } catch (err) {
        return res.status(500).json({error: 'Server error occurred'});
    }
});

app.patch("/profile", requireAuth, uploadAvatar, async (req, res) => {
    try {
        const {username, email, bio, github, linkedin, skills} = req.body;
        const avatar = req.file;

        if (!username || username.trim().length === 0) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: 'Username is required'});
        }

        if (!emailPattern.test(email)) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Invalid email format"});
        }

        const parsedSkills = skills ? JSON.parse(skills) : [];
        

        if (parsedSkills.length !== new Set(parsedSkills.map(s => s.toLowerCase())).size) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Skills contain duplicates"});
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await getDB().collection('users').findOne({_id: new ObjectId(req.session.userId)});

        if (!user) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(404).json({error: "User not found"});
        }

        if (normalizedEmail !== user.email) {
            const existingUser = await getDB().collection('users').findOne({email: normalizedEmail});
            if (existingUser) {
                if (avatar?.path) await deleteFile(avatar.path);
                return res.status(422).json({error: "User with such email already exists"});
            }
        }

        const updateFields = {
            username: username.trim(),
            email: normalizedEmail,
            skills: parsedSkills,
            "profile.bio": bio ?? "",
            "profile.github": github ?? "",
            "profile.linkedin": linkedin ?? "",
            updatedAt: new Date()
        };

        if (avatar) updateFields["profile.avatar"] = avatar.path;
        
        
        await getDB().collection("users").updateOne(
            {_id: new ObjectId(req.session.userId)},
            {$set: updateFields}
        );

        const oldAvatar = user.profile?.avatar;
        if (avatar && oldAvatar && oldAvatar !== updateFields["profile.avatar"]) {
            try {
                await deleteFile(oldAvatar);
            } catch (e) {
                console.error("Failed to delete old user avatar:", e);
            }
        }

        res.status(200).json({message: "Profile updated successfully"});

    } catch (e) {
        res.status(500).json({error: e.message || 'Server error occured'});
    }
});

app.patch("/password", requireAuth, async (req, res) => {
    try {
        const {currentPassword, newPassword, confirmPassword} = req.body;
        const userId = req.session.userId;

        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(422).json({error: "All fields are required"});
        }

        if (!passwordPattern.test(newPassword)) {
            return res.status(422).json({error: "New password does not meet requirements"});
        }

        if (newPassword !== confirmPassword) {
            return res.status(422).json({error: "Passwords do not match"});
        }

        const user = await getDB().collection('users').findOne({_id: new ObjectId(userId)});

        if (!user) return res.status(404).json({error: "User not found"});

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(422).json({error: "Current password is incorrect"});
        }

        const hashedNewPassword = await bcrypt.hash(newPassword, 12);
        await getDB().collection('users').updateOne(
            {_id: new ObjectId(userId)},
            {$set: {password: hashedNewPassword}}
        );

        res.status(200).json({message: "Password updated successfully"});
    } catch (e) {
        res.status(500).json({error: e.message || 'Server error occurred'});
    }
});

app.get("/sessions", requireAuth, async (req, res) => {
    try {
        const activeSessions = await getDB().collection('sessions').find({
            expires: {$gt: new Date()},
            session: {$regex: `"userId":"${req.session.userId}"`}
        }).toArray();

        const activeSessionIds = activeSessions.map(s => s._id);

        const userSessions = await getDB().collection('userSessions').find({
            sessionId: {$in: activeSessionIds}
        }).toArray();

        const formattedSessions = userSessions.map(info => {
            return {
                ...info,
                isCurrent: info.sessionId === req.sessionID
            }
        });

        res.status(200).json({sessions: formattedSessions});
    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to get sessions"});
    }
});

app.delete('/sessions/:sessionId', requireAuth, async (req, res) => {
    try {
        const session = await getDB().collection('userSessions').findOne({
            _id: new ObjectId(req.params.sessionId),
            userId: new ObjectId(req.session.userId)
        });

        if (!session) return res.status(404).json({error: "Session not found"});
        

        await getDB().collection('sessions').deleteOne({
            _id: session.sessionId
        });

        await getDB().collection('userSessions').deleteOne({
            _id: session._id
        });

        res.status(204).json({message: 'Session terminated successfully'});

    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to delete session"});
    }
});

app.delete('/sessions', requireAuth, async (req, res) => {
    try {
        const sessions = await db.collection('userSessions').find({
            userId: new ObjectId(req.session.userId),
            sessionId: {$ne: req.sessionID}
        }).toArray();

        const sessionIds = sessions.map(s => s.sessionId);

        await getDB().collection('sessions').deleteMany({
            _id: {$in: sessionIds}
        });

        await getDB().collection('userSessions').deleteMany({
            userId: new ObjectId(req.session.userId),
            sessionId: {$ne: req.sessionID}
        });

        res.status(204).json({message: 'Sessions terminated successfully'});

    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to delete sessions"});
    }
});


app.get("/settings/notifications", requireAuth, async (req, res) => {
    try {
        const user = await getDB().collection('users').findOne(
            {_id: new ObjectId(req.session.userId)},
            {projection: {"settings.notifications": true}}
        );
        if (!user) return res.status(404).json({error: "User not found"});        
        res.status(200).json({notificationsSettings: user.settings.notifications});
    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to fetch notifications settings"});   
    }
});

app.put("/settings/notifications", requireAuth, async (req, res) => {
    try {
        const {messagesAndMentions, projectsAndTeams, tasks, deliveryPreference, doNotDisturb} = req.body;
        
        const booleanFields = [messagesAndMentions, projectsAndTeams, tasks, doNotDisturb];

        if (!booleanFields.every(value => typeof value === "boolean")) {
            return res.status(422).json({error: "Invalid notification settings"});
        }

        if (!["in-app", "email", "muted"].includes(deliveryPreference)) {
            return res.status(422).json({error: "Invalid delivery preference"});
        }

        if (doNotDisturb && 
            (messagesAndMentions || projectsAndTeams || tasks || deliveryPreference !== "muted")) {
            return res.status(422).json({error: "Invalid settings when Do Not Disturb is enabled"});
        }
        
        const updateFields = {
            "settings.notifications.messagesAndMentions": messagesAndMentions,
            "settings.notifications.projectsAndTeams": projectsAndTeams,
            "settings.notifications.tasks": tasks,
            "settings.notifications.deliveryPreference": deliveryPreference,
            "settings.notifications.doNotDisturb": doNotDisturb,
            updatedAt: new Date()
        };

        const result = await getDB().collection("users").updateOne(
            {_id: new ObjectId(req.session.userId)},
            {$set: updateFields}
        );      

        if (result.matchedCount === 0) return res.status(404).json({error: "User not found"});
        
        res.status(200).json({message: "Updated successfully"});
    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to update notifications settings"});   
    }
});

app.get("/settings/privacy", requireAuth, async (req, res) => {
    try {
        const user = await getDB().collection('users').findOne(
            {_id: new ObjectId(req.session.userId)},
            {projection: {"settings.privacy": true}}
        );
        if (!user) return res.status(404).json({error: "User not found"});        
        res.status(200).json({privacySettings: user.settings.privacy});
    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to fetch privacy settings"});   
    }
});

app.put("/settings/privacy", requireAuth, async (req, res) => {
    try {
        const {incognito, profileViewedBy, emailVisibleBy, onlineStatus, messagedBy, isInvitable} = req.body;
        const booleanFields = [incognito, onlineStatus, isInvitable];

        if (!booleanFields.every(field => typeof field === "boolean")) {
            return res.status(422).json({error: "Invalid input"});
        }

        if (!["everyone", "devconnectMembers", "teammates"].includes(profileViewedBy)) {
            return res.status(422).json({error: "Invalid input"});
        }

        if (!["everyone", "hidden", "teammates"].includes(emailVisibleBy)) {
            return res.status(422).json({error: "Invalid input"});
        }

        if (!["everyone", "teammates"].includes(messagedBy)) {
            return res.status(422).json({error: "Invalid input"});
        }

        const updateFields = {
            "settings.privacy.incognito": incognito,
            "settings.privacy.profileViewedBy": profileViewedBy,
            "settings.privacy.emailVisibleBy": emailVisibleBy,
            "settings.privacy.onlineStatus": onlineStatus,
            "settings.privacy.messagedBy": messagedBy,
            "settings.privacy.isInvitable": isInvitable,
            updatedAt: new Date()
        };        

        const result = await getDB().collection("users").updateOne(
            {_id: new ObjectId(req.session.userId)},
            {$set: updateFields}
        );      

        if (result.matchedCount === 0) return res.status(404).json({error: "User not found"});
        
        res.status(200).json({message: "Updated successfully"});

    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to fetch privacy settings"});   
    }
});

// TODO: remove user references from projects, tasks, messages, and notifications
app.delete("/account", requireAuth, async (req, res) => {
    try {
        const {password} = req.body;
        
        const user = await getDB().collection('users').findOne({_id: new ObjectId(req.session.userId)});
        if (!user) return res.status(404).json({error: "User not found"}); 

        if (typeof password !== "string" || !password) {
            return res.status(422).json({error: "Password is missing"});
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) return res.status(422).json({error: "Invalid password"});

        const teams = await getDB().collection("teams").find(
            {"members.userId": user._id},
            {projection: {ownerId: true, members: true}}
        ).toArray();
        
        if (teams.length > 0) {
            for (const team of teams) {
                const isOwner = team.ownerId.toString() === user._id.toString();
        
                team.members = team.members.filter(m => m.userId.toString() !== user._id.toString());
        
                if (isOwner) {
                    let newOwner;
        
                    for (const member of team.members) {
                        if (member.role === "admin") {
                            newOwner = member;
                            break;
                        }
                    }
        
                    if (!newOwner && team.members.length > 0) {
                        const ranIndex = Math.floor(Math.random() * team.members.length);
                        newOwner = team.members[ranIndex];
                    }
        
                    if (!newOwner) {
                        await getDB().collection("teams").deleteOne({_id: team._id});
                        continue;
                    }
        
                    newOwner.role = "owner";
                    team.ownerId = newOwner.userId;
                }
        
                await getDB().collection("teams").updateOne(
                    {_id: team._id},
                    {
                        $set: {
                            ownerId: team.ownerId,
                            members: team.members,
                            updatedAt: new Date()
                        }
                    }
                );
            }
        }

        await getDB().collection("users").deleteOne({_id: new ObjectId(req.session.userId)});
        await getDB().collection("sessions").deleteMany({session: {$regex: `"userId":"${req.session.userId}"`}});
        await getDB().collection("userSessions").deleteMany({userId: new ObjectId(req.session.userId)});

        if (user.profile.avatar) await deleteFile(user.profile.avatar);

        res.clearCookie('devconnect.sid');

        res.status(200).json({message: "User deleted successfully"});
    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to delete your account"});  
    }
});


app.post("/forgot-password", async (req, res) => {
    try {
        const {email} = req.body;

        if (!emailPattern.test(email)) {
            return res.status(422).json({error: "Invalid email format"});
        }

        const normalizedEmail = email.trim().toLowerCase();
        const token = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
        const passResetExpires = new Date(Date.now() + 15 * 60 * 1000);

        const result = await getDB().collection("users").updateOne(
            {email: normalizedEmail}, {
                $set: {
                    passResetToken: hashedToken,
                    passResetExpires,
                },
            }
        );

        if (result.matchedCount === 0) {
            return res.status(200).json({message: "If that email exists, a reset link has been sent"});
        }

        const html = `
            <h1>Password Reset</h1>
            <p>
                You requested a password reset. Click this <a href="http://localhost:3000/reset-password?token=${token}" target="_blank">link</a> to set a new password.
            </p>
            <p>This link will expire in 15 minutes.</p>
        `;

        await transporter.sendMail({
            from: `"DevConnect" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: "Password reset request",
            html,
        });

        return res.status(200).json({message: "If that email exists, a reset link has been sent"});
    } catch (e) {
        return res.status(500).json({error: e.message || "Server error occurred"});
    }
});


app.post("/reset-password/:token", async (req, res) => {
    try {
        const token = req.params.token;
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
        const {password, confirmPassword} = req.body;

        if (!passwordPattern.test(password)) {
            return res.status(422).json({error: "Invalid password. It must be at least 8 chars long and must contain lowercase, uppercase character and a digit"});
        }

        if (password !== confirmPassword) {
            return res.status(422).json({error: "Passwords must match"});
        }

        const user = await getDB().collection("users").findOne({passResetToken: hashedToken});

        if (!user) {
            return res.status(400).json({ error: "Invalid or expired reset token" });
        }

        if (!user.passResetExpires || new Date() > new Date(user.passResetExpires)) {
            return res.status(400).json({ error: "Token has expired" });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await getDB().collection("users").updateOne(
            {_id: user._id}, {
                $set: {
                    password: hashedPassword,
                },
                $unset: {
                    passResetToken: "",
                    passResetExpires: "",
                },
            }
        );
        
        res.status(200).json({message: "Password has been reset successfully"});
    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred"});
    }

});


app.get("/developers", async (req, res) => {
    try {
        const page = Number.parseInt(req.query.page, 10) || 1;
        const limit = 10;

        if (page < 1) {
            return res.status(400).json({error: "Page must be a positive number"});
        }

        const totalDevelopers = await getDB()
            .collection("users")
            .countDocuments({"settings.privacy.incognito": false});

        const totalPages = Math.ceil(totalDevelopers / limit);

        const developers = await getDB()
            .collection("users")
            .find({"settings.privacy.incognito": false}, {
                projection: {
                    username: 1,
                    "profile.avatar": 1,
                    skills: 1
                }
            })
            .sort({createdAt: -1, _id: 1})
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();

        res.status(200).json({
            developers,
            page,
            limit,
            totalDevelopers,
            totalPages,
            hasNext: page < totalPages,
            hasPrevious: page > 1
        });

    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to fetch developers"});
    }
});

app.get("/developers/:userId", async (req, res) => {
    try {
        const userId = new ObjectId(req.params.userId);
        const viewerId = req.session?.userId;
        const isAuthenticated = Boolean(viewerId);
        const isOwnProfile = viewerId && viewerId === userId.toString();

        const user = await getDB().collection("users").findOne(
            {_id: userId}, 
            {projection: {password: false}}
        );

        if (!user) return res.status(404).json({error: "User not found"});

        const teams = await getDB().collection("teams").find(
            {"members.userId": userId}, 
            {projection: {members: true}}
        ).toArray();

        let areTeammates = false;
        
        if (isAuthenticated) {
            for (const team of teams) {
                if (team.members.findIndex(m => m.userId.toString() === viewerId) !== -1) {
                    areTeammates = true;
                    break;
                }
            }
        }

        const canView = (scope) => {
            if (isOwnProfile) return true;
            if (!scope || scope === "hidden") return false;
            if (scope === "everyone") return true;
            if (scope === "devconnectMembers") return isAuthenticated;
            if (scope === "teammates") return areTeammates;
            return false;
        };

        const isEmailVisible = canView(user.settings.privacy.emailVisibleBy);
        const isProfileVisible = canView(user.settings.privacy.profileViewedBy);

        if (!isProfileVisible) return res.status(403).json({error: "Hey, it seems that this developer has turned off profile visibility"})

        const formattedUser = {
            ...user,
            email: isEmailVisible ? user.email : null
        };

        res.status(200).json({user: formattedUser, areTeammates});

    } catch (e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to fetch a developer"});
    }
});

app.get("/teams", async (req, res) => {
    try {
        const page = Number.parseInt(req.query.page, 10) || 1;
        const {search, tab, tag} = req.query;
    

        if (!["community", "mine"].includes(tab)) {
            return res.status(400).json({error: "Invalid tab query param"});
        }

        if (tab === "mine" && !req.session.userId) {
            return res.status(401).json({error: "You have to be logged in to view this tab"});
        }

        if (page < 1) {
            return res.status(400).json({error: "Page must be a positive number"});
        }
        const limit = 12;
        const filters = [];
        const selectedTags = (Array.isArray(tag) ? tag : tag ? [tag] : [])
            .map(t => String(t).trim())
            .filter(Boolean);

        if (tab === "community") {
            filters.push({isPrivate: false});
        }

        if (tab === "mine") {
            filters.push({
                $or: [
                    {ownerId: new ObjectId(req.session.userId)},
                    {"members.userId": new ObjectId(req.session.userId)}
                ]
            });
        }

        function escapeRegex(str) {
            return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        }

        if (typeof search === "string" && search.trim()) {
            const regex = new RegExp(escapeRegex(search.trim()), "i");
            filters.push({
                $or: [{name: regex }, {description: regex}],
            });
        }

        if (selectedTags.length > 0) {
            filters.push({
                tags: {$in: selectedTags}
            });
        }

        const mongoFilter = filters.length > 0 ? {$and: filters} : {};

        const total = await getDB().collection("teams").countDocuments(mongoFilter);
        const totalPages = Math.ceil(total / limit);

        const teams = await getDB().collection("teams")
            .find(mongoFilter)
            .sort({createdAt: -1, _id: 1})
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();

        res.status(200).json({
            teams,
            page,
            limit,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrevious: page > 1
        });

    } catch(e) {
        res.status(500).json({error: e.message || "Server error occurred. Failed to fetch teams"});
    }
});

app.get("/teams/tags", async (req, res) => {
    try {
        const rawTags = await getDB()
            .collection("teams")
            .distinct("tags", {isPrivate: false});

        const seen = new Set();
        const tags = [];

        for (const tag of rawTags) {
            const trimmed = tag.trim();
            const normalized = trimmed.toLowerCase();

            if (trimmed && !seen.has(normalized)) {
                seen.add(normalized);
                tags.push(trimmed);
            }
        }
        tags.sort((a, b) => a.localeCompare(b));
        res.status(200).json({tags});
    } catch (e) {
        res.status(500).json({error: "Server error occurred. Failed to fetch available tags"});
    }
});

app.post("/teams/new", requireAuth, uploadAvatar, async (req, res) => {
    try {
        const {name, description, tags, openRoles, isRecruiting, isPrivate, joinPolicy, maxMembers} = req.body;
        const avatar = req.file;

        const trimmedName = typeof name === "string" ? name.trim() : "";
        const parsedTags = tags ? JSON.parse(tags) : [];
        const parsedOpenRoles = openRoles ? JSON.parse(openRoles) : [];
        const parsedIsPrivate = isPrivate === "true";
        const parsedIsRecruiting = isRecruiting === "true";
        const parsedMaxMembers = maxMembers ? Number.parseInt(maxMembers, 10) : null;
        const ownerId = new ObjectId(req.session.userId);
        const trimmedDescription = typeof description === "string" ? description.trim() : "";

        if (trimmedName.length < 3 || trimmedName.length > 64) {
            return res.status(422).json({error: "Name must be between 3 and 64 characters"});
        }

        if (trimmedDescription.length > 500) {
            return res.status(422).json({error: "Description must be <= 500 characters long"});
        }

        const finalJoinPolicy = parsedIsPrivate ? "invite-only" : joinPolicy;

        if (!["open", "approval", "invite-only"].includes(finalJoinPolicy)) {
            return res.status(422).json({error: "Invalid join policy value"});
        }

        if (parsedTags.length !== new Set(parsedTags.map(t => t.toLowerCase())).size) {
            return res.status(422).json({error: "Tags contain duplicates"});
        }
        if (parsedOpenRoles.length !== new Set(parsedOpenRoles.map(r => r.toLowerCase())).size) {
            return res.status(422).json({error: "Open roles contain duplicates"});
        }

        const result = await getDB().collection("teams").insertOne({
            name: trimmedName,
            description: trimmedDescription,
            tags: parsedTags,
            openRoles: parsedOpenRoles,
            avatar: avatar?.path ?? null,
            ownerId,
            members: [{userId: ownerId, role: "owner", joinedAt: new Date()}],
            maxMembers: parsedMaxMembers,
            isPrivate: parsedIsPrivate,
            isRecruiting: parsedIsRecruiting,
            joinPolicy: finalJoinPolicy,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        res.status(201).json({message: "Created successfully"});
    } catch(e) {
        res.status(500).json({error: "Server error occurred. Failed to create a team"});
    }
});


app.get("/teams/:teamId", requireAuth, async (req, res) => {
    try {
        const teamId = new ObjectId(req.params.teamId);

        const team = await getDB().collection("teams").findOne({_id: teamId});

        if (!team) return res.status(404).json({error: "Team not found"});
        
        const membersIds = team.members.map(m => m.userId);

        if (!membersIds.find(id => id.toString() === req.session.userId) && team.isPrivate) {
            return res.status(403).json({error: "This team is private and you are not a member"});
        }

        const members = await getDB().collection("users").find(
            {_id: {$in: membersIds}},
            {projection: {
                username: true,
                "profile.avatar": true,
                skills: true
            }}
        ).toArray();

        const membersMap = new Map(members.map(member => [member._id.toString(), member]));
        
        team.members = team.members.map(m => {
            const member = membersMap.get(m.userId.toString());
        
            return {
                ...m,
                user: member ? {
                    username: member.username,
                    avatar: member.profile.avatar,
                    skills: member.skills
                } : null
            };
        });

        res.status(200).json({team});

    } catch(e) {
        res.status(500).json({error: "Server error occurred. Failed to fetch a team"});
    }
});

app.put("/teams/:teamId", requireAuth, canEditTeam, uploadAvatar, async (req, res) => {
    try {
        const {name, description, tags, openRoles, isRecruiting, isPrivate, joinPolicy, maxMembers} = req.body;
        const avatar = req.file;

        const trimmedName = typeof name === "string" ? name.trim() : "";
        const trimmedDescription = typeof description === "string" ? description.trim() : "";
        const parsedTags = tags ? JSON.parse(tags) : [];
        const parsedOpenRoles = openRoles ? JSON.parse(openRoles) : [];
        const parsedIsPrivate = isPrivate === "true";
        const parsedIsRecruiting = isRecruiting === "true";
        const parsedMaxMembers = maxMembers ? Number.parseInt(maxMembers, 10) : null;

        if (trimmedName.length < 3 || trimmedName.length > 64) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Name must be between 3 and 64 characters"});
        }
        if (trimmedDescription.length > 500) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Description must be <= 500 characters long"});
        }

        const finalJoinPolicy = parsedIsPrivate ? "invite-only" : joinPolicy;

        if (!["open", "approval", "invite-only"].includes(finalJoinPolicy)) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Invalid join policy value"});
        }

        if (parsedTags.length !== new Set(parsedTags.map(t => t.toLowerCase())).size) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Tags contain duplicates"});
        }

        if (parsedOpenRoles.length !== new Set(parsedOpenRoles.map(r => r.toLowerCase())).size) {
            if (avatar?.path) await deleteFile(avatar.path);
            return res.status(422).json({error: "Open roles contain duplicates"});
        }

        const updateFields = {
            name: trimmedName,
            description: trimmedDescription,
            tags: parsedTags,
            openRoles: parsedOpenRoles,     
            maxMembers: parsedMaxMembers,
            isRecruiting: parsedIsRecruiting,
            isPrivate: parsedIsPrivate,
            joinPolicy: finalJoinPolicy,       
            updatedAt: new Date()
        };

        if (avatar) updateFields.avatar = avatar.path;
        
        
        await getDB().collection("teams").updateOne(
            {_id: req.team._id},
            {$set: updateFields}
        );

        const oldAvatar = req.team.avatar;
        if (avatar && oldAvatar && oldAvatar !== updateFields.avatar) {
            try {
                await deleteFile(oldAvatar);
            } catch (e) {
                console.error("Failed to delete old team avatar:", e);
            }
        }
        res.status(200).json({message: "Team updated successfully"});

    } catch(e) {
        res.status(500).json({error: "Server error occurred. Failed to edit a team"});
    }
});

// TODO: projects cleanup, chats and so on

app.delete("/teams/:teamId", requireAuth, canDeleteTeam, async (req, res) => {
    try {
        const team = req.team;

        await getDB().collection("teams").deleteOne({_id: team._id});

        if (team.avatar) {
            try {
                await deleteFile(team.avatar);
            } catch (e) {
                console.error("Failed to delete old team avatar:", e);
            }
        }

        res.status(200).json({message: "Team deleted successfully"});

    } catch (e) {
        res.status(500).json({error: "Failed to delete team"});
    }
});

app.post("/teams/:teamId/join", requireAuth, async (req, res) => {
    try {
        const teamId = new ObjectId(req.params.teamId);
        const userId = new ObjectId(req.session.userId);

        const team = await getDB().collection("teams").findOne(
            {_id: teamId},
            {projection: {
                name: true,
                members: true,
                maxMembers: true,
                isPrivate: true,
                joinPolicy: true,
            }}
        );

        if (!team) return res.status(404).json({error: "Team not found"});
        
        const isJoined = team.members.some((m) => m.userId.toString() === userId.toString());

        if (isJoined) {
            return res.status(400).json({error: "You can't join, since you are already in the team"});
        }

        if (team.isPrivate || team.joinPolicy === "invite-only") {
            return res.status(403).json({error: "This team is invite-only"});
        }

        if (team.maxMembers != null && team.members.length >= team.maxMembers) {
            return res.status(400).json({error: "You can't join, since the team is full"});
        }

        if (team.joinPolicy === "open") {
            const filter = {
                _id: teamId,
                "members.userId": {$ne: userId},
            };

            if (team.maxMembers != null) {
                filter.$expr = {$lt: [{$size: "$members"}, team.maxMembers]};
            }

            const result = await getDB().collection("teams").updateOne(filter, {
                $push: {
                    members: {
                        userId, 
                        role: "member", 
                        joinedAt: new Date()
                    },
                },
                $set: {updatedAt: new Date()},
            });

            if (result.modifiedCount === 0) {
                return res.status(409).json({error: "Could not join — team may be full or you are already a member"});
            }

            return res.status(200).json({message: "Welcome to your new team!"});
        }

        if (team.joinPolicy === "approval") {
            const result = await getDB().collection("teamRequests").insertOne({
                teamId,
                userId,
                type: "join_request",
                status: "pending",
                createdBy: userId,
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            const managerIds = team.members.filter(m => ["owner", "admin"].includes(m.role)).map(m => m.userId);

            await notifyMany(managerIds, {
                actorId: userId,
                type: "team_request",
                title: "New join request",
                message: `Someone requested to join ${team.name}`,
                metadata: {teamId, requestId: result.insertedId},
            }, transporter);

            return res.status(201).json({message: "Your request has been sent successfully"});
        }

        res.status(400).json({error: "Unsupported team join policy"});

    } catch (e) {
        if (e.code === 11000) {
            return res.status(409).json({error: "You already have a pending request or invite for this team"});
        }

        res.status(500).json({error: "Server error. Failed to join team"});
    }
});

app.post("/teams/:teamId/invites/:userId", requireAuth, canEditTeam, async (req, res) => {
    try {
        const teamId = new ObjectId(req.params.teamId);
        const team = req.team;
        const userId = new ObjectId(req.params.userId);

        const targetUser = await getDB().collection("users").findOne(
            {_id: userId},
            {projection: {_id: 1}}
        );

        if (!targetUser) return res.status(404).json({error: "User not found"});
        

        const isMember = team.members.some(m => m.userId.toString() === userId.toString());
        if (isMember) {
            return res.status(400).json({error: "This developer is already in the team"});
        }

        if (team.maxMembers != null && team.members.length >= team.maxMembers) {
            return res.status(400).json({
                error: "You can't invite people because the team is full. Expand capacity or remove a member first",
            });
        }

        const result = await getDB().collection("teamRequests").insertOne({
            teamId,
            userId,
            type: "invite",
            status: "pending",
            createdBy: new ObjectId(req.session.userId),
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        await notifyUser({
            recipientId: userId,
            actorId: new ObjectId(req.session.userId),
            type: "team_invite",
            title: "New team invite",
            message: `You were invited to join ${team.name}`,
            metadata: {teamId, requestId: result.insertedId},
        }, transporter);

        res.status(201).json({
            message: "Invitation sent successfully",
            requestId: result.insertedId,
        });

    } catch (e) {
        if (e.code === 11000) {
            return res.status(409).json({error: "This user already has a pending invite or join request for this team"});
        }

        res.status(500).json({error: "Server error. Failed to send an invite"});
    }
});

app.post("/team-requests/:requestId/accept", requireAuth, async (req, res) => {
    try {
        const requestId = new ObjectId(req.params.requestId);
        const userId = req.session.userId;

        const request = await getDB().collection("teamRequests").findOne({_id: requestId});

        if (!request) return res.status(404).json({error: "Request not found"});
    
        if (request.status !== "pending") {
            return res.status(400).json({error: "This request has already been processed"});
        }

        const team = await getDB().collection("teams").findOne(
            {_id: request.teamId},
            {projection: {members: 1, maxMembers: 1}}
        );

        if (!team) return res.status(404).json({error: "Team not found"});

        if (request.type === "invite") {
            if (request.userId.toString() !== userId) return res.status(403).json({error: "You can't accept this invitation"});
        } else if (request.type === "join_request") {

            const member = team.members.find(m => m.userId.toString() === userId);

            if (!member || !["owner", "admin"].includes(member.role)) {
                return res.status(403).json({error: "You don't have permission to accept join requests for this team"});
            }
        } else {
            return res.status(400).json({error: "Invalid request type"});
        }

        if (team.maxMembers != null && team.members.length >= team.maxMembers) {
            return res.status(400).json({error: "Cannot accept, since the team is already full"});
        }

        const now = new Date();

        await getDB().collection("teamRequests").updateOne(
            {_id: requestId, status: "pending"},
            {$set: { 
                status: "accepted", 
                updatedAt: now
            }}
        );
       
        const teamFilter = {
            _id: team._id,
            "members.userId": {$ne: request.userId},
        };
        if (team.maxMembers != null) {
            teamFilter.$expr = {$lt: [{$size: "$members"}, team.maxMembers]};
        }

        const result = await getDB().collection("teams").updateOne(teamFilter, {
            $push: {
                members: {
                    userId: request.userId,
                    role: "member",
                    joinedAt: now,
                },
            },
            $set: {updatedAt: now},
        });

        if (result.modifiedCount === 0) {
            await getDB().collection("teamRequests").updateOne(
                {_id: requestId},
                {$set: { 
                    status: "pending", 
                    updatedAt: new Date() 
                }}
            );
            return res.status(409).json({error: "Could not add member - team may be full or user is already a member"});
        }

        await notifyUser({
            recipientId: request.createdBy,
            actorId: new ObjectId(userId),
            type: request.type === "invite" ? "team_invite_accepted" : "team_request_accepted",
            title: request.type === "invite" ? "Team Invitation" : "Team Request",
            message: request.type === "invite" ? "Your team invitation was accepted" : "Your team request was accepted",
            metadata: {teamId: team._id, requestId}
        }, transporter);
        
        res.status(201).json({message: "Request accepted successfully"});
    } catch (e) {
        res.status(500).json({error: "Server error. Failed to accept request"});
    }
});

app.post("/team-requests/:requestId/reject", requireAuth, async (req, res) => {
    try {
        const requestId = new ObjectId(req.params.requestId);
        const userId = req.session.userId;
    
        const request = await getDB().collection("teamRequests").findOne({_id: requestId});

        if (!request) return res.status(404).json({error: "Request not found"});

        if (request.status !== "pending") {
            return res.status(400).json({error: "This request has already been processed"});
        }

        const team = await getDB().collection("teams").findOne(
            {_id: request.teamId},
            {projection: {members: true}}
        );
        if (!team) return res.status(404).json({error: "Team not found"});

        if (request.type === "invite") {
            if (request.userId.toString() !== userId) {
                return res.status(403).json({error: "You can't reject this invitation"});
            }
        } else if (request.type === "join_request") {
            const member = team.members.find((m) => m.userId.toString() === userId);

            if (!member || !["owner", "admin"].includes(member.role)) {
                return res.status(403).json({error: "You don't have permission to reject join requests for this team"});
            }
        } else {
            return res.status(400).json({error: "Invalid request type"});
        }

        const result = await getDB().collection("teamRequests").updateOne(
            {_id: requestId, status: "pending"},
            {$set: {
                status: "rejected", 
                updatedAt: new Date()
            }}
        );

        if (result.modifiedCount === 0) {
            return res.status(409).json({error: "This request has already been processed"});
        }

        await notifyUser({
            recipientId: request.createdBy,
            actorId: new ObjectId(userId),
            type: request.type === "invite" ? "team_invite_rejected" : "team_request_rejected",
            title: request.type === "invite" ? "Team Invitation" : "Team Request",
            message: request.type === "invite" ? "Your team invitation was rejected" : "Your team request was rejected",
            metadata: {teamId: team._id, requestId}
        }, transporter);

        res.status(201).json({message: "Request rejected successfully"});
    } catch (e) {
        res.status(500).json({error: "Server error. Failed to reject request"});
    }
});


app.get("/notifications", requireAuth, async (req, res) => {
    const notificationGroups = {
        teams: [
            "team_join",
            "team_request",
            "team_invite",
            "team_invite_accepted",
            "team_invite_rejected",
            "team_request_accepted",
            "team_request_rejected",
        ],
        invites: ["team_invite"],
        projects: ["project_update", "task_assigned"],
    };

    try {
        const userId = new ObjectId(req.session.userId);
    
        const filterKey = req.query.filter;
        const page = Number.parseInt(req.query.page, 10) || 1;
        const limit = Number.parseInt(req.query.limit, 10) || 20;
        const skip = (page - 1) * limit;

        const query = {userId};

        if (filterKey === "unread") {
            query.isRead = false;
        } else if (notificationGroups[filterKey]) {
            query.type = {$in: notificationGroups[filterKey]};
        }

        const collection = getDB().collection("notifications");

        const [notifications, totalCount, unreadCount] = await Promise.all([
            collection
            .find(query)
            .sort({createdAt: -1})
            .skip(skip)
            .limit(limit)
            .toArray(),
            collection.countDocuments(query),
            collection.countDocuments({userId, isRead: false}),
        ]);

        const totalPages = Math.max(1, Math.ceil(totalCount / limit));

        res.status(200).json({
            notifications,
            unreadCount,
            page,
            totalPages,
            hasNext: page < totalPages,
            hasPrevious: page > 1,
        });
    } catch (e) {
        res.status(500).json({error: "Server error. Failed to fetch notifications"});
    }
});

app.patch("/notifications/mark-as-read/:id", requireAuth, async (req, res) => {
    try {
        const notificationId = new ObjectId(req.params.id);
        const userId = new ObjectId(req.session.userId);

        const result = await getDB().collection("notifications").updateOne(
            {_id: notificationId, userId}, 
            {$set: {isRead: true}}
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({error: "Notification not found"});
        }

        res.status(200).json({message: "Message has been marked as read successfully"});

    } catch (e) {
        res.status(500).json({error: "Server error. Failed to mark notification as read"});
    }
});

app.patch("/notifications/mark-all-as-read", requireAuth, async (req, res) => {
    try {
        const userId = new ObjectId(req.session.userId);

        const result = await getDB().collection("notifications").updateMany(
            {userId, isRead: false},
            {$set: {isRead: true}}
        );

        res.status(200).json({
            message: "All notifications marked as read",
            updatedCount: result.modifiedCount,
        });
    } catch (e) {
        res.status(500).json({error: "Server error. Failed to mark notifications as read"});
    }
});

app.delete("/notifications/:id", requireAuth, async (req, res) => {
    try {
        const notificationId = new ObjectId(req.params.id);
        const userId = new ObjectId(req.session.userId);

        const result = await getDB().collection("notifications").deleteOne({
            _id: notificationId,
            userId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({error: "Notification not found"});
        }

        res.status(200).json({message: "Notification deleted successfully"});
    } catch (e) {
        res.status(500).json({error: "Server error. Failed to delete notification"});
    }
});



connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
});