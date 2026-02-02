/**
 * Cursors are encoded as base64 strings of "created_at,event_id".
 * This enables stable pagination even if created_at is identical for multiple events.
 */

export const encodeCursor = (createdAt: Date, eventId: string): string => {
    const payload = `${createdAt.toISOString()},${eventId}`;
    return Buffer.from(payload).toString('base64');
};

export const decodeCursor = (cursor: string): { createdAt: Date; eventId: string } | null => {
    try {
        const decoded = Buffer.from(cursor, 'base64').toString('ascii');
        const [dateStr, eventId] = decoded.split(',');

        const createdAt = new Date(dateStr);
        if (isNaN(createdAt.getTime()) || !eventId) {
            return null;
        }

        return { createdAt, eventId };
    } catch (err) {
        return null; // Invalid cursor format
    }
};
