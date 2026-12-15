require('dotenv').config();
const express = require('express');
const {connectDB, getDB} = require('./config/db');
const app = express();
const PORT = process.env.PORT;

app.use(express.json());





connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
});