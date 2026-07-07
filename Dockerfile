FROM node:20-slim

# postgresql-client provides pg_dump/pg_restore used by the backup feature
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY prisma ./prisma
RUN npx prisma generate

COPY . .

ENV NODE_ENV=production
EXPOSE 5000

CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
