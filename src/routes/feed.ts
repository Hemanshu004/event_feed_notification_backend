import { Router } from 'express';
import { getFeed } from '../services/feedService';

const router = Router();

router.get('/', async (req, res) => {
    try {
        const userId = req.query.user_id as string;
        const cursor = req.query.cursor as string;
        const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);

        if (!userId) {
            return res.status(400).json({ error: 'user_id is required' });
        }

        const result = await getFeed(userId, limit, cursor);
        res.json(result);
    } catch (error) {
        console.error('GET /feed error', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
