# Activity Feed & Notification Service

Production-ready backend service complying with strict specialized requirements.

## Architecture & Decisions

### 1. Event Ingestion (Strict Idempotency)
- **Mechanism**: `ON CONFLICT DO NOTHING` on unique constraint `(actor_id, verb, object_type, object_id)`.
- **Tradeoff**: We prioritize data integrity. Duplicate submissions are swallowed safely, returning the existing ID to the client to satisfy "at-least-once" delivery without data corruption.

### 2. Feed Retrieval: Fanout-on-Read
- **Design Intent**: As specifically requested by architecture constraints.
- **Implementation**: We store the target audience (`target_user_ids`) in the `events` table (using PostgreSQL `TEXT[]`) and use a GIN index (`idx_events_targets`) to query `WHERE target_user_ids @> ARRAY[user_id]`.
- **Ordering**: Deterministic `ORDER BY created_at DESC, event_id DESC` with stable cursor-based pagination.
- **Tradeoff**:
  - *Pros*: Space efficient (one row per event regardless of audience size). Real-time (no delay for fanout workers).
  - *Cons*: Read queries can be heavier than Fanout-on-Write for massive audiences. We mitigate this with GIN indexes and limited page size.

### 3. Notifications (SSE + Push)
- **Hybrid approach**:
  - **SSE**: Real-time push for active users. Single connection enforced per user.
  - **Polling/History**: Backed by a dedicated `notifications` table (Fanout-on-Write).
- **Why Separate Table?**: Notifications have state (`is_read`) and distinct lifecycle (e.g. valid for 30 days) compared to the permanent Activity Feed history. This allows independent scaling and cleanup.

## Scaling Plan ("If this ran in Prod")

1.  **Read Scaling**: The Fanout-on-Read approach hits a ceiling if `target_user_ids` is massive (millions).
    - *Fix*: Move to **Fanout-on-Write** (Materialized Feeds) using Redis Lists or Cassandra for high-volume users ("celebrities").
2.  **Notification Storms**: 1M users connected via SSE requires ephemeral port scaling.
    - *Fix*: Load Balancer (Nginx) + Multiple Node instances + Redis Pub/Sub to broadcast events across instances.
3.  **Database**:
    - *Fix*: Partition `events` table by time (monthly). Read replicas for the heavy `SELECT` queries.

## Load Testing
Prerequisites: `apt-get install apache2-utils`

1.  **Populate**: `sh scripts/seed_events.sh` (or curl loop)
2.  **Test Feed**:
    ```bash
    ab -c 50 -n 1000 "http://localhost:3000/feed?user_id=user_1"
    ```
3.  **Test SSE**: (Requires specific SSE benchmarking tool, or manual verification).

## Limitations
- **Memory Analytics**: Counts are approximate and lost on restart.
- **SSE Connection Limits**: Limited by single node's open file descriptors (approx 65k).
