# Prepara o three.js e o resumo em PDF, como na publicação, e serve o site com o nginx, na porta 8080.
FROM node:26-slim AS build
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium \
  && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium
WORKDIR /app
COPY package.json package-lock.json ./
COPY scripts ./scripts
RUN npm ci
COPY . .
# só o que a página usa, como em .github/workflows/deploy-pages.yml
RUN mkdir _site \
  && cp -R assets css js src index.html favicon.ico favicon.svg \
    apple-touch-icon.png site.webmanifest robots.txt sitemap.xml _site/ \
  && node scripts/pdf.js _site

FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/_site /usr/share/nginx/html
EXPOSE 8080
