"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEvent = void 0;
const db_1 = __importDefault(require("../db"));
const notificationService_1 = require("./notificationService");
const analyticsService_1 = require("./analyticsService");
const createEvent = async (payload) => {
    const { actor_id, verb, object_type, object_id, target_user_ids, created_at } = payload;
    // Validate manually as requested
    if (!actor_id || !verb || !object_type || !object_id || !Array.isArray(target_user_ids)) {
        throw new Error("Invalid payload");
    }
    const client = await db_1.default.connect();
    try {
        await client.query('BEGIN');
        // 1. Insert Event (Fanout-on-Read source)
        // STRICT IDEMPOTENCY: ON CONFLICT DO NOTHING
        const eventQuery = `
      INSERT INTO events (actor_id, verb, object_type, object_id, target_user_ids, created_at)
      VALUES ($1, $2, $3, $4, $5, COALESCE($6, NOW()))
      ON CONFLICT (actor_id, verb, object_type, object_id) 
      DO NOTHING
      RETURNING event_id, created_at
    `;
        // Explicitly cast the array to text[] to avoid pg type errors
        let res = await client.query(eventQuery, [actor_id, verb, object_type, object_id, target_user_ids, created_at]);
        let eventId;
        let eventDate;
        let isNew = false;
        if (res.rows.length === 0) {
            // DUPLICATE DETECTED
            // Prompt says "Duplicate events do NOT create multiple rows" and "Ignore duplicate inserts safely".
            // returning the existing ID is good practice for idempotency.
            const existing = await client.query('SELECT event_id, created_at FROM events WHERE actor_id = $1 AND verb = $2 AND object_type = $3 AND object_id = $4', [actor_id, verb, object_type, object_id]);
            if (existing.rows.length === 0) {
                // Should not happen inside repeatable read, but default is READ COMMITTED.
                // If we can't find it, maybe it was deleted? Or race condition.
                // Just return null or throw. 
                throw new Error('Event conflict detected but row not found');
            }
            eventId = existing.rows[0].event_id;
            eventDate = existing.rows[0].created_at;
        }
        else {
            eventId = res.rows[0].event_id;
            eventDate = res.rows[0].created_at;
            isNew = true;
        }
        // 2. Fanout to Notifications (Keep PUSH for notifications as they have state)
        // Only if NEW
        if (isNew && target_user_ids.length > 0) {
            const fanoutNotifyQuery = `
            INSERT INTO notifications (event_id, user_id, created_at)
            SELECT $1, unnest($2::text[]), $3
        `;
            await client.query(fanoutNotifyQuery, [eventId, target_user_ids, eventDate]);
        }
        await client.query('COMMIT');
        // Async Side Effects
        if (isNew) {
            const fullEvent = {
                event_id: eventId,
                actor_id, verb, object_type, object_id, target_user_ids,
                created_at: eventDate.toISOString()
            };
            target_user_ids.forEach(uid => {
                notificationService_1.notificationService.push(uid, fullEvent);
            });
            analyticsService_1.analyticsService.track(object_id);
        }
        return { event_id: eventId };
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('Create Event Error', err);
        throw err;
    }
    finally {
        client.release();
    }
};
exports.createEvent = createEvent;
