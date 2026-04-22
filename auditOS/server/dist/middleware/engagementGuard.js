"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireEngagementAccess = requireEngagementAccess;
const prisma_1 = require("../db/prisma");
function requireEngagementAccess(req, res, next) {
    const engagementId = req.params.engagementId || req.body.engagementId;
    if (!engagementId || !req.user)
        return res.status(400).json({ error: 'Missing engagement' });
    prisma_1.prisma.engagementPool.findFirst({
        where: { engagementId, userId: req.user.id },
    }).then(pool => {
        if (!pool)
            return res.status(403).json({ error: 'Not assigned to this engagement' });
        next();
    }).catch(() => res.status(500).json({ error: 'Server error' }));
}
