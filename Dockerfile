# Alpine = menos paquetes OS que Debian slim → suele marcar menos CVEs en escáneres (no garantiza cero).
# Runtime sin toolchain: dist + node_modules de producción generados en build con pnpm.
FROM node:24.15.0-alpine3.23 AS build
RUN apk update && apk upgrade --no-cache \
    && apk add --no-cache python3 make g++
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN rm -rf dist tsconfig.build.tsbuildinfo tsconfig.tsbuildinfo 2>/dev/null || true
RUN pnpm run build && test -f dist/app.controller.js && test -f dist/main.js
RUN pnpm prune --prod

FROM node:24.15.0-alpine3.23
RUN apk update && apk upgrade --no-cache
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json

EXPOSE 8003
CMD ["node", "dist/main.js"]
