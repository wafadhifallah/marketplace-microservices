FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package*.json ./
RUN NODE_OPTIONS="--max-old-space-size=1024" npm install --omit=dev --no-audit --no-fund
COPY . .

FROM node:20-alpine
WORKDIR /app
COPY --from=builder --chown=node:node /app ./
USER node
EXPOSE 50053
CMD ["npm", "start"]