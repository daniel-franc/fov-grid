# syntax=docker/dockerfile:1

FROM node:26-alpine AS deps
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN --mount=type=cache,target=/home/node/.npm,uid=1000,gid=1000 npm ci --no-audit --no-fund

FROM deps AS dev
COPY --chown=node:node . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# The production build starts from the checks, so a failing check stops it.
FROM dev AS check
RUN npm run check

FROM check AS build
RUN npm run build

FROM nginx/nginx-unprivileged:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080

# The tag must match @playwright/test in package.json, or Playwright cannot find its browsers.
FROM mcr.microsoft.com/playwright:v1.65.2-noble AS e2e
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
RUN chown pwuser:pwuser /app
USER pwuser
COPY --chown=pwuser:pwuser package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=pwuser:pwuser e2e ./e2e
CMD ["npm", "run", "e2e"]
