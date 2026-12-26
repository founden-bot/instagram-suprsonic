# Download public Instagram Reels (MP4/MP3), transcribe audio & generate SRT/VTT subtitles without login
FROM node:22-alpine

WORKDIR /app
COPY package.json index.js index.d.ts LICENSE README.md ./
COPY bin ./bin
RUN chmod +x /app/bin/cli.js \
    && ln -s /app/bin/cli.js /usr/local/bin/instagram-suprsonic \
    && mkdir -p /videos && chown node:node /videos

USER node
WORKDIR /videos
ENTRYPOINT ["instagram-suprsonic"]
CMD ["--help"]
