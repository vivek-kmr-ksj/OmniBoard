FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node public public
COPY --chown=node:node server server
COPY package*.json ./
RUN mkdir data && chown node:node data
USER node
ENV HOST=0.0.0.0 PORT=4173 DATA_DIR=/app/data
EXPOSE 4173
CMD ["node","server/main.js"]
