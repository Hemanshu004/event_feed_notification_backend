export interface EventPayload {
    actor_id: string;
    verb: string;
    object_type: string;
    object_id: string;
    target_user_ids: string[];
    created_at?: string;
}

export interface Event extends EventPayload {
    event_id: string;
    created_at: string; // ISO string from DB
}

export interface FeedItem extends Event {
    // Feed/Notification specific fields if any
}

export interface FeedResponse {
    items: FeedItem[];
    next_cursor: string | null;
}

export interface Notification extends Event {
    notification_id: string;
    is_read: boolean;
}
