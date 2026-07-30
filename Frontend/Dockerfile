# frontend/Dockerfile
# Serves the static frontend AND reverse-proxies /api and /uploads to the
# backend container, via nginx.conf. This means the browser only ever
# talks to this one origin -- no CORS configuration needed, and the
# frontend JS can use relative paths like /api/... instead of a
# hardcoded http://localhost:4000.

FROM nginx:alpine

# Source is "Frontend" (capital F on disk).
COPY Frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY Frontend /usr/share/nginx/html

# Don't ship the nginx.conf itself as a "static file" served to visitors
RUN rm -f /usr/share/nginx/html/nginx.conf /usr/share/nginx/html/Dockerfile

EXPOSE 80