
FROM node:24-alpine AS frontend-build
WORKDIR /app/frontend
COPY Frontend/package*.json ./
RUN npm ci
COPY Frontend/ .
# The browser calls the API on the same public origin in this image.
ENV VITE_API_URL=/api
RUN npm run build

FROM node:24-alpine AS production
WORKDIR /app/backend
COPY Backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node Backend/server.js ./
COPY --chown=node:node Backend/src ./src
COPY --from=frontend-build --chown=node:node /app/frontend/dist ./public
ENV NODE_ENV=production
ENV PORT=10000
USER node
EXPOSE 10000
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["npm", "start"]
