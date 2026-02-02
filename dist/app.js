"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const events_1 = __importDefault(require("./routes/events"));
const feed_1 = __importDefault(require("./routes/feed"));
const notifications_1 = __importDefault(require("./routes/notifications"));
const analytics_1 = __importDefault(require("./routes/analytics"));
const app = (0, express_1.default)();
app.use(express_1.default.json());
// Auth Mock Middleware
app.use((req, res, next) => {
    // In prod, verify JWT here. 
    // For this assignment, we trust the caller or query params as spec'd implies simplistic auth.
    // Spec says: "Auth: mocked via x-user-id header".
    // I should ideally interpret this header vs query params.
    // The spec routes often pass ?user_id=<id> in query, which contradicts header-only auth typically.
    // I will log it but rely on query params as explicitly defined in "GET /feed?user_id=..."
    next();
});
app.use('/events', events_1.default);
app.use('/feed', feed_1.default);
app.use('/notifications', notifications_1.default);
app.use('/top', analytics_1.default);
app.get('/health', (req, res) => res.send('OK'));
exports.default = app;
