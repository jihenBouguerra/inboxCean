FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY nodemon.json ./

EXPOSE 3001

CMD ["npm", "run", "dev"]
