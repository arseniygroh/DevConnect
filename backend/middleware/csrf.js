const crypto = require("crypto");

function ensureCsrfToken(req, res, next) {
    if (req.session && !req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    }
    next();
}

function verifyCsrfToken(req, res, next) {
    if (["GET", "OPTIONS"].includes(req.method)) {
        return next();
    }
  
    const clientToken = req.headers['x-csrf-token'];
    const sessionToken = req.session?.csrfToken;
  
    if (!clientToken || !sessionToken) return res.status(403).json({error: "Missing CSRF token"});
    
    const clientBuf = Buffer.from(clientToken);
    const sessionBuf = Buffer.from(sessionToken);
  
    if (clientBuf.length !== sessionBuf.length || !crypto.timingSafeEqual(sessionBuf, sessionBuf)) {
        return res.status(403).json({error: 'Invalid CSRF token'});
    }
  
    next();
}

module.exports = {ensureCsrfToken, verifyCsrfToken};