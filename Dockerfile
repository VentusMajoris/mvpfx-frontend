# ---- Build stage ----
FROM node:20-alpine AS build
WORKDIR /app

COPY alu-ai/package*.json ./

RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY alu-ai/. .
RUN npm run build

# ---- Runtime stage ----
FROM nginx:1.27-alpine
WORKDIR /usr/share/nginx/html

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf.template /etc/nginx/templates/nginx.conf.template
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh && sed -i 's/\r$//' /docker-entrypoint.sh

EXPOSE 80
ENV API_ORIGIN=http://127.0.0.1:8000
CMD ["/docker-entrypoint.sh"]