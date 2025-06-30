FROM node:lts-alpine AS build

WORKDIR /app
COPY . .
RUN npm install
RUN npm run build


FROM node:lts-alpine

ARG OPENID_CONFIG_URL
ENV OPENID_CONFIG_URL=$OPENID_CONFIG_URL

ARG OAUTH_CLIENT_ID
ENV OAUTH_CLIENT_ID=$OAUTH_CLIENT_ID

ARG OAUTH_CLIENT_SECRET
ENV OAUTH_CLIENT_SECRET=$OAUTH_CLIENT_SECRET

ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/build /app
COPY --from=build /app/src/views /app/views
COPY --from=build /app/src/public /app/public
COPY package.json .
RUN npm install

ENTRYPOINT ["node", "server"]
