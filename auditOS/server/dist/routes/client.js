"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../db/prisma");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
// In-memory OTP store for demo (use Redis in production)
const otpStore = new Map();
// Partner invites client — generates OTP
router.post('/invite', auth_1.requireAuth, (0, auth_1.requireRole)('MANAGER', 'PARTNER'), async (req, res) => {
    const { email, engagementId } = req.body;
    if (!email || !engagementId)
        return res.status(400).json({ error: 'email and engagementId required' });
    const otp = crypto_1.default.randomInt(100000, 999999).toString();
    const key = `${email}:${engagementId}`;
    otpStore.set(key, { otp, email, engagementId, expires: Date.now() + 10 * 60 * 1000 });
    // In production this sends via Nodemailer — for demo just return it
    console.log(`[CLIENT INVITE] OTP for ${email}: ${otp}`);
    // Store token record
    await prisma_1.prisma.clientToken.upsert({
        where: { id: `client-${email.replace('@', '_').replace('.', '_')}-${engagementId}` },
        update: { active: true, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
        create: {
            id: `client-${email.replace('@', '_').replace('.', '_')}-${engagementId}`,
            engagementId, email,
            token: crypto_1.default.randomBytes(32).toString('hex'),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
    });
    res.json({ ok: true, otp, message: `OTP sent to ${email} (shown here for demo)` });
});
// Client submits OTP — gets JWT
router.post('/verify-otp', async (req, res) => {
    const { email, engagementId, otp } = req.body;
    if (!email || !engagementId || !otp)
        return res.status(400).json({ error: 'Missing fields' });
    const key = `${email}:${engagementId}`;
    const record = otpStore.get(key);
    if (!record || record.otp !== otp || Date.now() > record.expires) {
        return res.status(401).json({ error: 'Invalid or expired OTP' });
    }
    otpStore.delete(key);
    const token = jsonwebtoken_1.default.sign({ email, engagementId, role: 'CLIENT', id: `client-${email}` }, JWT_SECRET, { expiresIn: '8h' });
    res.cookie('client_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 8 * 60 * 60 * 1000 });
    res.json({ ok: true, engagementId });
});
// Client portal — get shared status (read-only, no internal data)
router.get('/portal/:engagementId', async (req, res) => {
    const token = req.cookies?.client_token;
    if (!token)
        return res.status(401).json({ error: 'Not authenticated' });
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        if (decoded.engagementId !== req.params.engagementId)
            return res.status(403).json({ error: 'Forbidden' });
        const engagement = await prisma_1.prisma.engagement.findUnique({
            where: { id: req.params.engagementId },
            select: { clientName: true, engagementCode: true, startDate: true, targetDate: true, status: true, frameworks: true },
        });
        const responses = await prisma_1.prisma.controlResponse.findMany({ where: { engagementId: req.params.engagementId } });
        const total = 100;
        const compliant = responses.filter(r => r.status === 'COMPLIANT').length;
        const partial = responses.filter(r => r.status === 'PARTIAL').length;
        const nonCompliant = responses.filter(r => r.status === 'NON_COMPLIANT').length;
        // Client only sees summary stats — no findings detail, no auditor notes
        res.json({ engagement, stats: { total, compliant, partial, nonCompliant, assessed: compliant + partial + nonCompliant } });
    }
    catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});
exports.default = router;
