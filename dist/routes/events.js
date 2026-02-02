"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const eventService_1 = require("../services/eventService");
const router = (0, express_1.Router)();
router.post('/', async (req, res) => {
    try {
        const { actor_id, verb, object_type, object_id, target_user_ids } = req.body;
        // Basic validation
        if (!actor_id || !verb || !object_type || !object_id || !Array.isArray(target_user_ids)) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const result = await (0, eventService_1.createEvent)(req.body);
        // If result is null/duplicate, we still return 200 OK often in feed systems, but here we return the ID.
        res.status(201).json(result);
    }
    catch (error) {
        console.error('POST /events error', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});
exports.default = router;
