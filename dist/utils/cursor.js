"use strict";
/**
 * Cursors are encoded as base64 strings of "created_at,event_id".
 * This enables stable pagination even if created_at is identical for multiple events.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeCursor = exports.encodeCursor = void 0;
const encodeCursor = (createdAt, eventId) => {
    const payload = `${createdAt.toISOString()},${eventId}`;
    return Buffer.from(payload).toString('base64');
};
exports.encodeCursor = encodeCursor;
const decodeCursor = (cursor) => {
    try {
        const decoded = Buffer.from(cursor, 'base64').toString('ascii');
        const [dateStr, eventId] = decoded.split(',');
        const createdAt = new Date(dateStr);
        if (isNaN(createdAt.getTime()) || !eventId) {
            return null;
        }
        return { createdAt, eventId };
    }
    catch (err) {
        return null; // Invalid cursor format
    }
};
exports.decodeCursor = decodeCursor;
