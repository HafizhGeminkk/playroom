FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production PORT=3000 PLAYROOM_DB=/data/db.json
VOLUME /data
EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]
