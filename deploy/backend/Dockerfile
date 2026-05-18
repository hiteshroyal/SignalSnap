FROM node:20-alpine

WORKDIR /app

# Install dependencies first (cache layer)
COPY package*.json ./
RUN npm ci --only=production

# Copy Prisma schema
COPY prisma ./prisma

# Generate Prisma client
RUN npx prisma generate

# Copy source
COPY src ./src

EXPOSE 4000

# Wait for DB then migrate and start
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
