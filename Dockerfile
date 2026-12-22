FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node public public
COPY --chown=node:node server server
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev --ignore-scripts
RUN mkdir data && chown node:node data
USER node
ENV OMNI_REQUIRE_LOGIN=1 HOST=0.0.0.0 PORT=4173 DATA_DIR=/app/data
EXPOSE 4173
CMD ["node","server/main.js"]
