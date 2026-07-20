# Multi-stage build for the Monocle Angular frontend.
# Stage 1: build the static bundle. Angular 13 requires Node 16.
FROM node:16-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve the static files with nginx.
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/monocle-frontend /usr/share/nginx/html
EXPOSE 80
