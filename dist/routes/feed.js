"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const feedService_1 = require("../services/feedService");
const router = (0, express_1.Router)();
router.get('/', async (req, res) => {
    try {
        const userId = req.query.user_id;
        const cursor = req.query.cursor;
        const limit = Math.min(parseInt(req.query.limit) || 20, 50);
        if (!userId) {
            return res.status(400).json({ error: 'user_id is required' });
        }
        const result = await (0, feedService_1.getFeed)(userId, limit, cursor);
        res.json(result);
    }
    catch (error) {
        console.error('GET /feed error', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});
exports.default = router;
