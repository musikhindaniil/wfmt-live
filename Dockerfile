FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund && test -s node_modules/hls.js/dist/hls.min.js
COPY dist/ dist/
COPY studio/ studio/
COPY server/ server/
RUN mkdir -p preview data && npm run build && chown node:node data && chmod 700 data
ENV HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node","server/start.cjs"]
