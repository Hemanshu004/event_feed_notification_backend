"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = void 0;
const db_1 = __importDefault(require("../db"));
/**
 * SSE Implementation with robust error handling and cleanup.
 */
class NotificationService {
    constructor() {
        this.connections = new Map();
    }
    subscribe(userId, res) {
        // 1. Enforce one connection per user? (Spec says "One connection per user")
        // If user connects again, close old one? Or reject new one?
        // Usually we allow multiple tabs (multiple connections). 
        // But spec says "One connection per user". STRICT.
        if (this.connections.has(userId)) {
            const existing = this.connections.get(userId);
            existing?.forEach(conn => {
                try {
                    conn.end(); // Close existing
                }
                catch (e) { }
            });
            this.connections.delete(userId);
        }
        if (!this.connections.has(userId)) {
            this.connections.set(userId, new Set());
        }
        this.connections.get(userId).add(res);
        const cleanup = () => {
            const userConns = this.connections.get(userId);
            if (userConns) {
                userConns.delete(res);
                if (userConns.size === 0) {
                    this.connections.delete(userId);
                }
            }
        };
        // Handle client disconnect
        res.on('close', cleanup);
        res.on('error', cleanup);
    }
    push(userId, event) {
        const userConns = this.connections.get(userId);
        if (!userConns)
            return;
        const data = JSON.stringify(event);
        const packet = `data: ${data}\n\n`;
        userConns.forEach(res => {
            // Prevent writing to closed stream
            if (res.writableEnded || res.closed)
                return;
            try {
                res.write(packet);
            }
            catch (e) {
                console.error(`SSE push failed for ${userId}`, e);
                res.end();
                userConns.delete(res);
            }
        });
    }
    startHeartbeat() {
        setInterval(() => {
            this.connections.forEach((conns, userId) => {
                conns.forEach(res => {
                    if (res.writableEnded || res.closed)
                        return;
                    try {
                        res.write(': heartbeat\n\n');
                    }
                    catch (e) {
                        conns.delete(res);
                    }
                });
                if (conns.size === 0)
                    this.connections.delete(userId);
            });
        }, 15000); // 15s heartbeat
    }
    async getHistory(userId, since) {
        const client = await db_1.default.connect();
        try {
            // Index Usage: idx_notifications_user_time (user_id, created_at DESC)
            let query = `
            SELECT 
                n.notification_id, e.event_id, e.actor_id, e.verb, e.object_type, e.object_id, e.created_at, n.is_read
            FROM notifications n
            JOIN events e ON n.event_id = e.event_id
            WHERE n.user_id = $1
          `;
            const params = [userId];
            if (since) {
                const date = new Date(since);
                if (!isNaN(date.getTime())) {
                    query += ` AND n.created_at > $2`;
                    params.push(date.toISOString());
                }
            }
            query += ` ORDER BY n.created_at DESC LIMIT 50`;
            const res = await client.query(query, params);
            return res.rows.map((row) => ({
                ...row,
                created_at: row.created_at.toISOString(),
                target_user_ids: []
            }));
        }
        finally {
            client.release();
        }
    }
}
exports.notificationService = new NotificationService();
exports.notificationService.startHeartbeat();
