FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.mjs ./
COPY src/landing/ src/landing/
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json server.mjs ./
COPY --chown=node:node src/ src/
COPY --chown=node:node public/ public/
COPY --from=build --chown=node:node /app/public/experience/ public/experience/
COPY --chown=node:node licenses/ licenses/
RUN mkdir /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=3000 CROWN_DB_PATH=/data/crown.sqlite
USER node
EXPOSE 3000
VOLUME ["/data"]
CMD ["node", "server.mjs"]
