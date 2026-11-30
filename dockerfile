
# STAGE 1 : Build Frontend
FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend

COPY Frontend/package*.json ./

RUN npm ci

COPY Frontend/ .

RUN npm run build

# STAGE 2 : Backend + Frontend
FROM node:22-alpine

WORKDIR /app/backend

COPY Backend/package*.json ./

RUN npm ci --omit=dev

COPY Backend/ .

COPY --from=frontend-build /app/frontend/dist ./public

ENV NODE_ENV=production

EXPOSE 10000

CMD ["npm", "start"]
