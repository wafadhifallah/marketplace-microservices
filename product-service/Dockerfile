# Stage 1: Installation et compilation des dépendances
FROM node:20-alpine AS builder
WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Stage 2: Image finale légère
FROM node:20-alpine
WORKDIR /app

COPY --from=builder --chown=node:node /app ./
USER node

EXPOSE 50052

CMD ["npm", "start"]