FROM node:24-alpine
RUN apk add --no-cache tzdata
WORKDIR /app
ENV TZ=Asia/Jakarta
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
EXPOSE 4000
USER node
CMD ["node", "src/server.js"]
