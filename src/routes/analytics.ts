import { Router } from 'express';
import { analyticsService } from '../services/analyticsService';

const router = Router();

router.get('/top', (req, res) => {
    const windowStr = req.query.window as string || '1m';

    // Parse window: 1m, 5m, 1h
    let windowMs = 60 * 1000;
    if (windowStr === '5m') windowMs = 5 * 60 * 1000;
    if (windowStr === '1h') windowMs = 60 * 60 * 1000;

    const top = analyticsService.getTop(windowMs);
    res.json({
        window: windowStr,
        top
    });
});

export default router;
