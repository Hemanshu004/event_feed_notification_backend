"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analyticsService_1 = require("../services/analyticsService");
const router = (0, express_1.Router)();
router.get('/top', (req, res) => {
    const windowStr = req.query.window || '1m';
    // Parse window: 1m, 5m, 1h
    let windowMs = 60 * 1000;
    if (windowStr === '5m')
        windowMs = 5 * 60 * 1000;
    if (windowStr === '1h')
        windowMs = 60 * 60 * 1000;
    const top = analyticsService_1.analyticsService.getTop(windowMs);
    res.json({
        window: windowStr,
        top
    });
});
exports.default = router;
