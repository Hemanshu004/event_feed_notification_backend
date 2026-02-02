-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Events table: Immutable log of all activities
-- Events table: Immutable log of all activities
CREATE TABLE IF NOT EXISTS events (
    event_id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    actor_id VARCHAR(255) NOT NULL,
    verb VARCHAR(50) NOT NULL,
    object_type VARCHAR(50) NOT NULL,
    object_id VARCHAR(255) NOT NULL,
    -- Storing targets in the event for Fanout-on-Read
    target_user_ids TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Idempotency constraint: Prevent duplicate events
    CONSTRAINT events_idempotency_key UNIQUE (actor_id, verb, object_type, object_id)
);

-- GIN Index for "Fanout-on-Read"
-- Allows querying events where a user is in target_user_ids
CREATE INDEX IF NOT EXISTS idx_events_targets ON events USING GIN (target_user_ids);

-- Timeline index for sorting
CREATE INDEX IF NOT EXISTS idx_events_time ON events (created_at DESC, event_id DESC);

-- Notifications: Separate table for user notifications (Push model for active alerts)
-- We keep this Fanout-on-Write because notifications typically have state (read/unread) 
-- and are a distinct product feature from the Feed (history).
CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    event_id UUID NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    is_read BOOLEAN DEFAULT FALSE
);

-- Index for polling notifications (newest first)
CREATE INDEX IF NOT EXISTS idx_notifications_user_time ON notifications(user_id, created_at DESC);
