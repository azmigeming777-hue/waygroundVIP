FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --include=dev

COPY . .

RUN NODE_OPTIONS=--max-old-space-size=512 npm run build

ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "start"]


