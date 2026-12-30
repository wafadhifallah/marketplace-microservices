# Stage 1: Installation des dépendances
FROM node:lts-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev --legacy-peer-deps

COPY . .

# Stage 2: Image finale légère
FROM node:lts-alpine
WORKDIR /app

COPY --from=builder --chown=node:node /app ./
USER node

# CHANGE CE NUMÉRO selon le dossier :
# 3000 pour api-gateway | 50051 pour user-service | 50052 pour product-service | 50053 pour order-service
EXPOSE 3000

CMD ["npm", "start"]