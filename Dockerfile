FROM node:24-alpine AS deps
RUN apk add --no-cache tzdata
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci

FROM node:24-alpine AS builder
RUN apk add --no-cache tzdata
WORKDIR /app
ENV TZ=Asia/Jakarta
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN NODE_TLS_REJECT_UNAUTHORIZED=0 npx prisma generate && npm run build

FROM node:24-alpine AS runner
RUN apk add --no-cache tzdata
WORKDIR /app
ENV NODE_ENV=production
ENV TZ=Asia/Jakarta
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
USER node
CMD ["node", "server.js"]
