FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN if [ -f package.json ]; then npm ci; else echo "package.json missing; install skipped for scaffold"; fi

COPY . .
RUN if [ -f prisma/schema.prisma ]; then npx prisma generate; fi
RUN if [ -f package.json ]; then npm run build; fi

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Run as the image's unprivileged user; only local photo storage needs write access.
RUN mkdir -p /app/storage && chown -R node:node /app/storage
USER node

EXPOSE 3000

CMD ["sh", "-lc", "if [ -f package.json ]; then npm start --if-present || node dist/index.js; else echo 'Backend scaffold ready; package.json missing.' && tail -f /dev/null; fi"]
