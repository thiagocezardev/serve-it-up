FROM node:22-alpine
WORKDIR /app
COPY index.html maps.js game.js render.js ui.js studio.js online.js server.js transport.js ./
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.js"]
