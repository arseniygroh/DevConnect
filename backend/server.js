require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const bcrypt = require('bcryptjs');
const {connectDB, getDB} = require('./config/db');
const {ObjectId} = require('mongodb');
const cors = require("cors");
const app = express();
const PORT = process.env.PORT;
const requireAuth = require("./middleware/authentication");
const {ensureCsrfToken, verifyCsrfToken} = require("./middleware/csrf");

const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

app.use(express.json());

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-CSRF-Token']
}));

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

app.get('/me', requireAuth, async (req, res) => {
    try {
        const user = await getDB().collection('users').findOne(
            {_id: new ObjectId(req.session.userId)},
            {projection: {password: false}}
        );
        if (!user) {
            return req.session.destroy(err => {
                if (err) {
                  return res.status(500).json({error: 'Failed to delete session cookie'});
                }
                res.clearCookie('devconnect.sid');
                return res.status(401).json({error: 'Please log in.'});
            });
        }
        return res.status(200).json({user, csrfToken: req.session.csrfToken});
    } catch (err) {
        res.status(500).json({error: err.message});
    }
});



connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
});