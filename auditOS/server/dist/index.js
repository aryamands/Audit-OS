"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const compression_1 = __importDefault(require("compression"));
const morgan_1 = __importDefault(require("morgan"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const auth_1 = __importDefault(require("./routes/auth"));
const engagements_1 = __importDefault(require("./routes/engagements"));
const controls_1 = __importDefault(require("./routes/controls"));
const evidence_1 = __importDefault(require("./routes/evidence"));
const flags_1 = __importDefault(require("./routes/flags"));
const approvals_1 = __importDefault(require("./routes/approvals"));
const insights_1 = __importDefault(require("./routes/insights"));
const report_1 = __importDefault(require("./routes/report"));
const users_1 = __importDefault(require("./routes/users"));
const notifications_1 = __importDefault(require("./routes/notifications"));
const client_1 = __importDefault(require("./routes/client"));
const risk_1 = __importDefault(require("./routes/risk"));
const policies_1 = __importDefault(require("./routes/policies"));
const ncr_1 = __importDefault(require("./routes/ncr"));
const techstack_1 = __importDefault(require("./routes/techstack"));
const phase_1 = __importDefault(require("./routes/phase"));
const copilot_1 = __importDefault(require("./routes/copilot"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 4000;
app.use((0, helmet_1.default)({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:'],
            connectSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },
    // Hide server fingerprint
    hidePoweredBy: true,
}));
app.use((0, cors_1.default)({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
}));
app.use((0, compression_1.default)());
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json({ limit: '25mb' }));
app.use((0, morgan_1.default)('dev'));
// Rate limiting for auth endpoints
const authLimiter = (0, express_rate_limit_1.default)({ windowMs: 15 * 60 * 1000, max: 20, message: { error: 'Too many attempts' } });
app.use('/api/auth', authLimiter, auth_1.default);
app.use('/api/engagements', engagements_1.default);
app.use('/api/controls', controls_1.default);
app.use('/api/evidence', evidence_1.default);
app.use('/api/flags', flags_1.default);
app.use('/api/approvals', approvals_1.default);
app.use('/api/insights', insights_1.default);
app.use('/api/report', report_1.default);
app.use('/api/users', users_1.default);
app.use('/api/notifications', notifications_1.default);
app.use('/api/client', client_1.default);
app.use('/api/risk', risk_1.default);
app.use('/api/policies', policies_1.default);
app.use('/api/ncr', ncr_1.default);
app.use('/api/techstack', techstack_1.default);
app.use('/api/phase', phase_1.default);
app.use('/api/copilot', copilot_1.default);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', ts: Date.now() }));
// Generic error handler — never leak stack traces to client
app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'An unexpected error occurred' });
});
app.listen(PORT, () => console.log(`AuditOS API running on :${PORT}`));
