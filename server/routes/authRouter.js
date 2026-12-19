const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../model/user');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const passwordMinLength = 8;
const passwordMaxBytes = 72;
const cookieSameSite = process.env.COOKIE_SAME_SITE || 'lax';
const cookieSecure = process.env.NODE_ENV === 'production' || cookieSameSite === 'none';
const cookieOptions = {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSameSite,
    path: '/'
};

const getJwtSecret = () => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured');
    }
    return process.env.JWT_SECRET;
};

router.post('/signup', async (req, res, next) => {
    try {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!/^[a-z0-9_]{3,30}$/.test(username)) {
            return res.status(400).json({
                message: 'Username must be 3–30 characters and contain only letters, numbers, and underscores'
            });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: 'A valid email address is required' });
        }
        if (password.length < passwordMinLength || Buffer.byteLength(password, 'utf8') > passwordMaxBytes) {
            return res.status(400).json({ message: 'Password must be at least 8 characters and no more than 72 bytes' });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        await User.create({ username, email, passwordHash });
        return res.status(201).json({ message: 'Account created successfully' });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Username or email is already registered' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        return next(error);
    }
});

router.post('/login', async (req, res, next) => {
    try {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const identifier = typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!identifier || !password) {
            return res.status(400).json({ message: 'Username or email and password are required' });
        }

        const user = await User.findOne({
            $or: [{ username: identifier }, { email: identifier }]
        }).select('+passwordHash');

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({ message: 'Invalid username/email or password' });
        }

        const token = jwt.sign({ sub: user.id }, getJwtSecret(), { expiresIn: '1d' });
        res.cookie('token', token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });
        return res.status(200).json({
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (error) {
        return next(error);
    }
});

router.post('/logout', (req, res) => {
    res.clearCookie('token', cookieOptions);
    return res.status(204).end();
});

router.get('/me', authMiddleware, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.sub).select('_id username email');
        if (!user) {
            res.clearCookie('token', cookieOptions);
            return res.status(401).json({ message: 'Session is no longer valid' });
        }
        return res.status(200).json({
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
