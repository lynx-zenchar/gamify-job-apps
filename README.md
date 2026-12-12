# JobventureQuest

A self-hosted, gamified job application tracker featuring XP progression, ranks, achievements, streaks, and application analytics.

<img width="1194" height="909" alt="image" src="https://github.com/user-attachments/assets/78abf468-218a-4fc7-b712-1a906515609f" />



## Prerequisites

- Docker
- Docker Compose

## Quick Start

Clone the repository and start the application:

```bash
git clone https://github.com/lynx-zenchar/gamify-job-apps.git
cd gamify-job-apps
docker compose up -d --build
```

Access the application at **http://localhost:8000**.

No additional configuration is required for local use.

## Environment Configuration

To customize the port or enable access from other devices, create a `.env` file in the project root alongside `compose.yaml`.

```bash
cp .env.example .env
```

Edit `.env` with your preferred configuration:

```dotenv
JVQ_BIND=0.0.0.0
JVQ_PORT=8085
JVQ_ALLOWED_HOSTS=192.168.1.100,myserver,myserver.example.com
```

| Variable | Default | Description |
|---|---|---|
| `JVQ_BIND` | `127.0.0.1` | Network interface to bind to. Use `0.0.0.0` to listen on all interfaces. |
| `JVQ_PORT` | `8000` | Host port used to access the application. |
| `JVQ_ALLOWED_HOSTS` | Empty | Comma-separated list of additional permitted IP addresses and hostnames. |

Replace the example addresses with your server's actual IP addresses or hostnames. Do not include `http://`, `https://`, or port numbers in `JVQ_ALLOWED_HOSTS`.

Apply configuration changes:

```bash
docker compose up -d --force-recreate
```

The application will now be accessible at `http://<server-ip>:<JVQ_PORT>`.

> **Note:** If you encounter an `Invalid host header` error, ensure the IP address or hostname you are accessing is included in `JVQ_ALLOWED_HOSTS`.

> **Security:** Authentication is currently disabled. Only expose the application to trusted networks. Keep your `.env` file out of version control.

## Docker Commands

| Command | Description |
|---|---|
| `docker compose up -d` | Start the application |
| `docker compose stop` | Stop the application |
| `docker compose restart` | Restart the application |
| `docker compose up -d --build` | Rebuild after source code changes |
| `docker compose logs -f` | View live logs |
| `docker compose ps` | Check container status |

## Data Persistence

Application data is stored locally in `./data/quest.sqlite` and persists across container restarts and rebuilds.

CSV and JSON exports are available through the application's Settings menu.
