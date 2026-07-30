# backend/Dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies first (better Docker layer caching -- only
# reinstalls when package.json actually changes)
COPY package.json ./
RUN npm install --omit=dev

# Copy source code
# Source is "Database" (capital D on disk); the app code expects "database"
# (lowercase) at runtime, so the copy renames it in the image.
COPY backend ./backend
COPY Database ./database

# database/data and backend/uploads get mounted as volumes in
# docker-compose.yml, so data survives container restarts/rebuilds.

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1

CMD ["node", "backend/server.js"]