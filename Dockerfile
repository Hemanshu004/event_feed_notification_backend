FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

FROM node:18-alpine

RUN apk add --no-cache bash

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/db/schema.sql ./dist/db/
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
# Copy source migration files if needed, or compile them. 
# Since we use ts-node for migration in dev, for prod we should compile or use a plain js migration script.
# For simplicity in this assignment, we'll keep the source for migration or assume dist/db/migrate.js exists.
COPY --from=builder /app/src ./src 

# Add wait-for-it script for robust startup
COPY wait-for-it.sh .
RUN chmod +x wait-for-it.sh

EXPOSE 3000

CMD ["npm", "start"]
