const fs = require("fs/promises");
const path = require("path");

module.exports = async (filePath) => {
    const p = path.join(__dirname, "..", filePath);
    try {
        await fs.unlink(p);
    } catch (e) {
        throw e;
    }
};