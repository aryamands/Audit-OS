"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addClient = addClient;
exports.removeClient = removeClient;
exports.notifyUser = notifyUser;
exports.notifyEngagement = notifyEngagement;
// In-memory SSE client store — keyed by userId
const clients = new Map();
function addClient(userId, res) {
    if (!clients.has(userId))
        clients.set(userId, []);
    clients.get(userId).push(res);
}
function removeClient(userId, res) {
    const list = clients.get(userId) || [];
    clients.set(userId, list.filter(r => r !== res));
}
function notifyUser(userId, event) {
    const list = clients.get(userId) || [];
    const data = `data: ${JSON.stringify(event)}\n\n`;
    list.forEach(res => { try {
        res.write(data);
    }
    catch {
        removeClient(userId, res);
    } });
}
// Notify all members of an engagement
function notifyEngagement(userIds, event) {
    userIds.forEach(id => notifyUser(id, event));
}
