# Nginx Load Balancer — Live Demo

A small project that shows how an **Nginx reverse-proxy** can load-balance traffic
across three identical **NestJS** backend instances, with a built-in UI that
visualises the request flow in real time.

```
                ┌──────────────┐
        ┌──────►│   app1:3000  │
        │       └──────────────┘
┌────────┐ ┌────────┐ ┌──────────────┐
│ Client │►│ Nginx  │►│   app2:3000  │
└────────┘ └────────┘ └──────────────┘
        │       ┌──────────────┐
        └──────►│   app3:3000  │
                └──────────────┘
```

## Quick start

```bash
docker compose up --build
```

Then open <http://localhost:8080> in your browser.

You'll see:

- An animated **flow diagram** (client → Nginx → backends).
- A **Send Request** button (plus `Send 10` and `Start Auto`).
- A **distribution chart** showing how many requests each backend served.
- A **request log** with the responding hostname, PID and latency.

## What's where

| File                | Purpose                                                 |
| ------------------- | ------------------------------------------------------- |
| `src/`              | NestJS app exposing `GET /api/info` and `GET /api/health`. |
| `nginx.conf`        | Reverse-proxy config: serves `public/` + proxies `/api/`. |
| `docker-compose.yml`| Spins up `app1`, `app2`, `app3` + `nginx_lb`.           |
| `public/`           | The browser UI (HTML / CSS / vanilla JS + SVG diagram). |

## How a request flows

1. Browser → `http://localhost:8080/api/info`.
2. Nginx listens on `:80`, matches `location /api/`.
3. The `upstream backend` pool picks `app1` / `app2` / `app3` using
   **round-robin** (default). Change strategy in `nginx.conf` (`least_conn` or
   `ip_hash`).
4. Nginx forwards the request via `proxy_pass`. If the chosen backend fails,
   `proxy_next_upstream` retries the next one.
5. The chosen NestJS container replies with its `hostname`, `pid` and
   `requestCount`.
6. Nginx adds an `X-Upstream` response header so you can see who answered, even
   from `curl`:

   ```bash
   curl -i http://localhost:8080/api/info
   ```

## Try things out

- **See round-robin** — click *Send 10* and watch the distribution split ~ evenly.
- **Simulate failure** — `docker stop app2`. After a few requests Nginx marks
  it unhealthy (`max_fails=3 fail_timeout=10s`) and stops routing to it.
- **Sticky sessions** — uncomment `ip_hash;` in `nginx.conf` and restart Nginx,
  every request from the same client will hit the same backend.

## Endpoints (on each NestJS instance)

| Method | Path          | Description                                      |
| ------ | ------------- | ------------------------------------------------ |
| GET    | `/api/info`   | Returns `{ hostname, pid, requestCount, ... }`.  |
| GET    | `/api/health` | Liveness probe used by Docker `healthcheck`.     |

## Local dev (without Docker)

```bash
npm install
npm run start:dev
# then GET http://localhost:3000/api/info
```
