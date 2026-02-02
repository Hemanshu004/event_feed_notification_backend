"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notificationService_1 = require("../services/notificationService");
const router = (0, express_1.Router)();
// SSE Stream
router.get('/stream', (req, res) => {
    const userId = req.query.user_id;
    if (!userId) {
        return res.status(400).json({ error: 'user_id required' });
    }
    // SSE Headers
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
    });
    // Keep-alive preamble
    res.write(': connected\n\n');
    notificationService_1.notificationService.subscribe(userId, res);
});
// Polling
router.get('/', async (req, res) => {
    const userId = req.query.user_id;
    const since = req.query.since;
    if (!userId) {
        return res.status(400).json({ error: 'user_id required' });
    }
    try {
        const updates = await notificationService_1.notificationService.getHistory(userId, since);
        res.json({ items: updates });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal error' });
    }
});
exports.default = router;
