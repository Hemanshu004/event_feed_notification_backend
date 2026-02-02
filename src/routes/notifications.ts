import { Router } from 'express';
import { notificationService } from '../services/notificationService';

const router = Router();

// SSE Stream
router.get('/stream', (req, res) => {
    const userId = req.query.user_id as string;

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

    notificationService.subscribe(userId, res);
});

// Polling
router.get('/', async (req, res) => {
    const userId = req.query.user_id as string;
    const since = req.query.since as string;

    if (!userId) {
        return res.status(400).json({ error: 'user_id required' });
    }

    try {
        const updates = await notificationService.getHistory(userId, since);
        res.json({ items: updates });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal error' });
    }
});

export default router;
