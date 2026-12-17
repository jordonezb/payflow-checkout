FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npx prisma generate || true

EXPOSE 3000

CMD ["sh", "-c", "npx prisma generate && npx prisma db push --skip-generate || true; npm run start:dev"]
