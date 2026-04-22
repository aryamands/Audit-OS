"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEMO_USERS = void 0;
exports.signToken = signToken;
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
// Demo mode: mock AD login — dropdown role switcher
exports.DEMO_USERS = [
    { id: 'user-auditor-1', email: 'riya.sharma@kpmg.com', name: 'Riya Sharma', role: 'AUDITOR' },
    { id: 'user-auditor-2', email: 'arjun.mehta@kpmg.com', name: 'Arjun Mehta', role: 'AUDITOR' },
    { id: 'user-manager-1', email: 'priya.nair@kpmg.com', name: 'Priya Nair', role: 'MANAGER' },
    { id: 'user-partner-1', email: 'vikram.das@kpmg.com', name: 'Vikram Das', role: 'PARTNER' },
];
function signToken(payload) {
    return jsonwebtoken_1.default.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}
function requireAuth(req, res, next) {
    const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];
    if (!token)
        return res.status(401).json({ error: 'Unauthorised' });
    try {
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid token' });
    }
}
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        next();
    };
}
