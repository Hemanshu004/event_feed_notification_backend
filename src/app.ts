import express from 'express';
import eventsRouter from './routes/events';
import feedRouter from './routes/feed';
import notificationsRouter from './routes/notifications';
import analyticsRouter from './routes/analytics';

const app = express();

app.use(express.json());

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

app.use('/events', eventsRouter);
app.use('/feed', feedRouter);
app.use('/notifications', notificationsRouter);
app.use('/top', analyticsRouter);

app.get('/health', (req, res) => res.send('OK'));

export default app;
