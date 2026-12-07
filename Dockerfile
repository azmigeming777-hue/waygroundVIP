FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build
RUN mkdir -p /app/data/saved-quizzes /app/public/custom-avatars

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
