FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY package.json server.mjs seed.mjs curriculum.mjs learning.mjs exam-report.mjs api-learning.mjs classroom.mjs lesson-prep.mjs voice-service.mjs ./
COPY neo4j ./neo4j
COPY public ./public
COPY build.mjs ./build.mjs
COPY worker ./worker
RUN node build.mjs
ENV HOST=0.0.0.0 NODE_ENV=production PORT=4317
RUN mkdir .runtime && chown -R node:node /app
USER node
EXPOSE 4317
CMD ["node","server.mjs"]
