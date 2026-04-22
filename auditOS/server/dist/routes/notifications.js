"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const notifications_1 = require("../services/notifications");
const router = (0, express_1.Router)();
router.use(auth_1.requireAuth);
router.get('/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    const userId = req.user.id;
    (0, notifications_1.addClient)(userId, res);
    // Heartbeat every 25s to keep connection alive
    const hb = setInterval(() => { try {
        res.write(': ping\n\n');
    }
    catch {
        clearInterval(hb);
    } }, 25000);
    req.on('close', () => { clearInterval(hb); (0, notifications_1.removeClient)(userId, res); });
});
exports.default = router;
