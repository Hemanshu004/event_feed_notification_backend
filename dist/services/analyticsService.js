"use strict";
/**
 * In-memory sliding window for approximate frequency counts.
 * Uses a Ring Buffer of time buckets.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsService = void 0;
class AnalyticsService {
    constructor() {
        this.buckets = [];
        this.WINDOW_SIZE_MS = 60 * 60 * 1000; // Keep up to 1h data
        this.BUCKET_SIZE_MS = 10 * 1000; // 10 second buckets resolution
        this.MAX_BUCKETS = this.WINDOW_SIZE_MS / this.BUCKET_SIZE_MS;
        // Initialize empty or just let it grow. 
        // Optimization: Pre-allocate? JS arrays are dynamic.
    }
    // Record an event
    track(objectId) {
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
    getTop(windowMs) {
        const now = Date.now();
        const cutoff = now - windowMs;
        // Aggregate counts from all valid buckets
        const aggregate = new Map();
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
    prune(now) {
        const cutoff = now - this.WINDOW_SIZE_MS;
        // Remove buckets older than 1h
        // Since we push in order, we can shift from front
        while (this.buckets.length > 0 && this.buckets[0].timestamp < cutoff) {
            this.buckets.shift();
        }
    }
}
// Singleton
exports.analyticsService = new AnalyticsService();
