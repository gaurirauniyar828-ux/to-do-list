const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    if (!process.env.JWT_SECRET) {
        return next(new Error('JWT_SECRET is not configured'));
    }

    const authHeader = req.headers.authorization;
    const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = req.cookies?.token || headerToken;
    if (!token) {
        return res.status(401).json({ error: 'A bearer token is required' });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};