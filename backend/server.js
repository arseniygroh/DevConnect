require('dotenv').config();
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');
const {connectDB, getDB} = require('./config/db');
const app = express();
const PORT = process.env.PORT;

const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

app.use(express.json());

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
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
        const result = await users.insertOne({ 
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

        req.session.userId = result.insertedId.toString();
        return res.status(201).json({message: 'Registered successfully', user: {username, email, _id: result.insertedId.toString()}});
    } catch (e) {
        return res.status(500).json({error: "Server error"});
    }
});



connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
});