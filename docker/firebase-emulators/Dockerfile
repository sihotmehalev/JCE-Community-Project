FROM node:24-trixie-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openjdk-25-jre-headless curl \
  && rm -rf /var/lib/apt/lists/*

ARG FIREBASE_TOOLS_VERSION=15.39.0
RUN npm install -g firebase-tools@${FIREBASE_TOOLS_VERSION} \
  && npm cache clean --force

# Download emulator binaries at build time so starting the container needs no network.
RUN firebase setup:emulators:firestore && firebase setup:emulators:ui

WORKDIR /firebase

EXPOSE 4000 4400 4500 8080 9099 9150

CMD ["firebase", "emulators:start", "--only", "auth,firestore", "--project", "demo-heartalks"]
