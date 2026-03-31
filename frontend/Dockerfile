FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY vite.config.ts ./
COPY tailwind.config.ts ./
COPY postcss.config.js ./
COPY tsconfig.json ./
COPY tsconfig.node.json ./
COPY components.json ./
COPY index.html ./

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
