FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @workspace/community-health-assistant run build

FROM nginx:1.27-alpine
COPY artifacts/community-health-assistant/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/artifacts/community-health-assistant/dist/public /usr/share/nginx/html
EXPOSE 80
