import pool from '../db';
import { FeedResponse, Event } from '../types';
import { decodeCursor, encodeCursor } from '../utils/cursor';

const feedCache = new Map<string, { data: FeedResponse, timestamp: number }>();
const CACHE_TTL_MS = 5000;

export const getFeed = async (userId: string, limit: number = 20, cursor?: string): Promise<FeedResponse> => {
    if (!cursor && feedCache.has(userId)) {
        const cached = feedCache.get(userId)!;
        if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
            return cached.data;
        }
    }

    const client = await pool.connect();
    try {
        // FANOUT-ON-READ Implementation
        // We query the EVENTS table directly using the GIN index on target_user_ids
        // The @> operator checks if target_user_ids array contains the user_id.
        let query = `
      SELECT 
        event_id, actor_id, verb, object_type, object_id, target_user_ids, created_at
      FROM events
      WHERE target_user_ids @> ARRAY[$1]
    `;

        const params: any[] = [userId];
        let paramIdx = 2;

        if (cursor) {
            const decoded = decodeCursor(cursor);
            if (decoded) {
                // Tuple comparison for stable pagination
                query += ` AND (created_at, event_id) < ($${paramIdx}, $${paramIdx + 1})`;
                params.push(decoded.createdAt, decoded.eventId);
                paramIdx += 2;
            }
        }

        // Deterministic ordering
        query += ` ORDER BY created_at DESC, event_id DESC LIMIT $${paramIdx}`;
        params.push(limit);

        const res = await client.query(query, params);

        const items: Event[] = res.rows.map((row: any) => ({
            ...row,
            created_at: row.created_at.toISOString()
        }));

        let next_cursor = null;
        if (items.length > 0) {
            const lastItem = items[items.length - 1];
            next_cursor = encodeCursor(new Date(lastItem.created_at), lastItem.event_id);
        }

        const response = { items, next_cursor };

        if (!cursor) {
            feedCache.set(userId, { data: response, timestamp: Date.now() });
        }

        return response;
    } finally {
        client.release();
    }
};
