# Deployment

The supported topology is a static frontend build plus the backend Compose stack on a Linux VM. MongoDB is external (for example, a managed MongoDB service); Kafka, Zookeeper, and Redis run privately in Compose with named persistent volumes. No cloud-provider-specific configuration is required.

## Backend VM

1. Install Docker Engine and the Docker Compose plugin. Configure a MongoDB URI and allow the VM to reach that MongoDB deployment.
2. Copy `.env.example` to `.env` in this directory. Replace the MongoDB URI, public frontend origin, and all secret placeholders with deployment values. Keep `.env` private and out of source control. Configure Google OAuth and Cloudinary credentials if those features are needed; configure an OpenRouter key if dashboard AI features are needed.
3. From this directory, build and start the services:

   ```sh
   docker compose config
   docker compose up --build -d
   docker compose ps
   ```

The API and Socket.IO gateways are published only on the VM loopback interface (`127.0.0.1:3000` and `127.0.0.1:11000`). Kafka's host listener is likewise bound to loopback on port 9092 for local development; all Compose services use its private Docker-network listener. Configure the VM's HTTPS reverse proxy to route API requests to port 3000 and Socket.IO/WebSocket traffic to port 11000, preserving the `/socket.io/` path and WebSocket upgrade headers. Point `VITE_BASE_URL` and `VITE_SOCKET_GATEWAY_URL` at the corresponding public HTTPS endpoints. Set `CORS_ORIGIN` to the frontend's exact origin, without a trailing slash; for the current Cloudflare Workers deployment this is `https://prod-x-frontend.bishtaman88102.workers.dev`. The API and Socket.IO gateways allow credentialed requests and the `Authorization` header from that exact origin.

The refresh token is an HTTP-only cookie. `COOKIE_SAME_SITE` accepts `lax`, `strict`, or `none` and defaults to `lax`; use `none` for the current frontend/API cross-site demo. `SameSite=None` always requires `Secure`, and production cookies are always `Secure`. Browsers or privacy settings that block third-party cookies may still prevent refresh-cookie delivery in this cross-site topology; a same-site custom domain for frontend and API is the reliable production approach. The access token stays in memory and is restored on page load through the refresh endpoint.

Do not expose Kafka, Zookeeper, Redis, or the internal microservice ports to the Internet. Allow only SSH and the reverse proxy's HTTPS port(s) at the VM firewall. Kafka and Redis data, and Zookeeper state, survive container recreation in named volumes; `docker compose down -v` permanently removes those volumes.

## Static frontend

Build `frontend` with Node.js 20.19+ and `npm ci && npm run build`. Set `VITE_BASE_URL`, `VITE_SOCKET_GATEWAY_URL`, and `VITE_GOOGLE_CLIENT_ID` in the static host's build environment; Vite embeds these values into public JavaScript, so never put secrets in `VITE_*` variables. Publish the generated `frontend/dist` directory and configure the host to serve `index.html` for client-side routes (SPA fallback). Set the Google OAuth authorized JavaScript origin to the deployed frontend origin.

## Local development

The existing service `dev` scripts and localhost defaults remain suitable for direct local development. Set frontend build-time values in `frontend/.env` and service settings in the service process environment (or that service's `.env`); the production Compose stack uses Docker service DNS names instead of localhost.
