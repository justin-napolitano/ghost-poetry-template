# Deployment on DigitalOcean (single droplet)

This template is designed to work well on a single DigitalOcean droplet.

## 1. Create a droplet

- Choose a basic plan (e.g. 2GB RAM / 1 vCPU to start)
- Ubuntu LTS is a good base image
- Add SSH keys for access

## 2. Install Docker

On the droplet:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg lsb-release

curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

echo   "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu   $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
```

(Or follow DigitalOcean's official Docker docs.)

## 3. Copy this repo/zip to the droplet

On your machine:

```bash
scp -r headleasss-template/ root@your-droplet-ip:/opt/headleasss-template
```

On the droplet:

```bash
cd /opt/headleasss-template
cp .env.example .env
# edit .env with real passwords and config
nano .env
```

## 4. Start the stack

```bash
docker compose up -d --build
```

This will:

- Start Postgres, MySQL, Ghost, and the app
- Run migrations for the app DB

## 5. Add a reverse proxy + TLS (optional but recommended)

For production, you typically want HTTPS and proper domain routing. You can:

- Use a separate reverse proxy container (e.g. Caddy or Traefik), or
- Use a DigitalOcean Load Balancer in front of the droplet

For example domains:

- `poetry.yourdomain.com` → Ghost (`ghost` container, port 2368)
- `control.yourdomain.com` → App (`app` container, port 3000)

## 6. Scaling considerations

- Start with one droplet; when traffic grows, resize the droplet.
- If you outgrow a single box:
  - Move Postgres to DigitalOcean Managed Postgres
  - Move Ghost's DB to DigitalOcean Managed MySQL
  - Run multiple app containers behind a DO Load Balancer

Because migrations are idempotent and the stack is containerized,
moving to a new droplet or adding managed DBs is straightforward.
