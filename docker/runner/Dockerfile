FROM node:22-slim

LABEL dp.runner.languages="typescript,cpp"

WORKDIR /runner

RUN apt-get update \
  && apt-get install -y --no-install-recommends g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json vitest.config.mjs entrypoint.mjs dp_test.hpp /runner/

RUN npm install --omit=dev --no-audit --no-fund \
  && groupadd --gid 10001 runner \
  && useradd --uid 10001 --gid 10001 --no-create-home --shell /usr/sbin/nologin runner \
  && chmod -R a+rX /runner

ENV HOME=/tmp
ENV TMPDIR=/tmp
ENV NODE_ENV=test

USER 10001:10001

ENTRYPOINT ["node", "/runner/entrypoint.mjs"]
