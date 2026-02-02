/**
 * In-memory sliding window for approximate frequency counts.
 * Uses a Ring Buffer of time buckets.
 */

interface Bucket {
    timestamp: number;
    counts: Map<string, number>;
}

class AnalyticsService {
    private buckets: Bucket[] = [];
    private readonly WINDOW_SIZE_MS = 60 * 60 * 1000; // Keep up to 1h data
    private readonly BUCKET_SIZE_MS = 10 * 1000; // 10 second buckets resolution
    private readonly MAX_BUCKETS = this.WINDOW_SIZE_MS / this.BUCKET_SIZE_MS;

    constructor() {
        // Initialize empty or just let it grow. 
        // Optimization: Pre-allocate? JS arrays are dynamic.
    }

    // Record an event
    track(objectId: string) {
        const now = Date.now();
        const currentBucketTs = Math.floor(now / this.BUCKET_SIZE_MS) * this.BUCKET_SIZE_MS;

        let bucket = this.buckets[this.buckets.length - 1];

        // Create new bucket if needed
        if (!bucket || bucket.timestamp !== currentBucketTs) {
            bucket = { timestamp: currentBucketTs, counts: new Map() };
            this.buckets.push(bucket);
            // Prune old buckets lazily or here
            this.prune(now);
        }

        // Increment count
        bucket.counts.set(objectId, (bucket.counts.get(objectId) || 0) + 1);
    }

    getTop(windowMs: number): { object_id: string; count: number }[] {
        const now = Date.now();
        const cutoff = now - windowMs;

        // Aggregate counts from all valid buckets
        const aggregate = new Map<string, number>();

        // Iterate backwards for efficiency? Or just filter.
        for (const bucket of this.buckets) {
            if (bucket.timestamp >= cutoff) {
                for (const [id, count] of bucket.counts) {
                    aggregate.set(id, (aggregate.get(id) || 0) + count);
                }
            }
        }

        // Sort and return top 100
        return Array.from(aggregate.entries())
            .map(([object_id, count]) => ({ object_id, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 100);
    }

    private prune(now: number) {
        const cutoff = now - this.WINDOW_SIZE_MS;
        // Remove buckets older than 1h
        // Since we push in order, we can shift from front
        while (this.buckets.length > 0 && this.buckets[0].timestamp < cutoff) {
            this.buckets.shift();
        }
    }
}

// Singleton
export const analyticsService = new AnalyticsService();
