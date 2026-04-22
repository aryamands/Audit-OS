"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Demo-mode login — picks user from dropdown, issues JWT
router.post('/demo-login', (req, res) => {
    const { userId } = req.body;
    const user = auth_1.DEMO_USERS.find(u => u.id === userId);
    if (!user)
        return res.status(400).json({ error: 'Unknown demo user' });
    const token = (0, auth_1.signToken)(user);
    res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 8 * 60 * 60 * 1000,
    });
    res.json({ user });
});
router.post('/logout', (_req, res) => {
    res.clearCookie('token');
    res.json({ ok: true });
});
router.get('/me', (req, res) => {
    const token = req.cookies?.token;
    if (!token)
        return res.status(401).json({ error: 'Not logged in' });
    try {
        const jwt = require('jsonwebtoken');
        const user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-in-prod');
        res.json({ user });
    }
    catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});
router.get('/demo-users', (_req, res) => {
    res.json(auth_1.DEMO_USERS);
});
exports.default = router;
