FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS deps

WORKDIR /usr/src/tarpisto

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base

ENV PORT 9000
ENV ENV production
ENV NODE_ENV production
ENV APP_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

WORKDIR /usr/src/tarpisto

# Bash for starting server, curl for container health checking
RUN apk add --no-cache bash curl

COPY --from=deps /usr/src/tarpisto/node_modules ./node_modules
COPY . .

# Security test image
FROM base AS security

CMD ["bash", "./scripts/start-security-test-server.sh"]

# Prod image
FROM base AS prod

RUN rm ./scripts/start-security-test-server.sh

CMD ["bash", "./scripts/start-prod-server.sh"]