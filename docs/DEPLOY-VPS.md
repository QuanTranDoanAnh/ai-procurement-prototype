# Running the prototype on an Ubuntu server

Written on 29 December 2026, for the project owner. This guide runs the prototype on one Ubuntu server (22.04 or 24.04) for demos. The prototype itself calls no other host, except the model behind "SAP Business AI (simulated)" when live mode is on (slice S13). It is not a production deployment and not SAP BTP.

What was checked on the development computer on 29 December 2026 (Windows, Node.js 24, same repository):
- `npx cds serve` starts the custom server `srv/server.js`. The launchpad, SAPUI5 under `/ui5/`, OData and `/mcp` answer as they do with `npm start`.
- The same holds with `NODE_ENV=production`: the mocked sign-in stays on, because `package.json` configures it explicitly.
- CAP reads `.env` from the working directory into the environment.

The steps on Ubuntu itself, nginx and Let's Encrypt are **not verified**: they are standard commands, written down here without a test server.

## 1. What to know before you expose it

| Point | What it means | What to do |
|---|---|---|
| Sign-in is mocked | The demo users `anna`, `ben`, `jonas`, `katrin` and `miriam` have no password. Anyone who reaches the apps can sign in as any of them and, for example, confirm an exception. | Do not open the apps to the internet. Allow only your own IP addresses in nginx (section 5), or reach the server through a VPN such as Tailscale. |
| No basic auth in front | The mocked sign-in uses HTTP Basic itself, in the `Authorization` header. A second basic auth in nginx would use the same header and break the sign-in, and `/mcp` uses that header for its key. | Restrict by IP address or VPN, not by a password in nginx. |
| `/mcp` | Protected by one key per demo user (`MCP_KEY_…` in `.env`). Without a key every call is refused (401, checked). Copilot Studio calls from Microsoft's cloud, whose addresses you do not control. | Leave only `/mcp` open to everyone; choose long random keys. |
| Live mode | With `SAP_AI_MODE=live`, questions go to the model of your `OPENAI_API_KEY`, and the key sits on the server. | Use `SAP_AI_MODE=prepared` unless the demo needs live answers. Make `.env` readable only by the service user. |
| Data in memory | SQLite `:memory:`. Every restart loads the demo data again, with dates relative to the start. | Restart the service or run the reset of slice S12 before a demo (section 6). |

## 2. Prepare the server

```sh
sudo apt update && sudo apt install -y git nginx certbot python3-certbot-nginx
# Node.js 22 LTS (package.json requires >= 22.9)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version

sudo useradd --system --create-home --home-dir /opt/prototype --shell /usr/sbin/nologin prototype
```

You also need a DNS name that points to the server, for example `demo.example.com`.

## 3. Install the prototype

```sh
sudo -u prototype -s /bin/bash
cd /opt/prototype
git clone https://github.com/<owner>/ai-procurement-prototype.git app
cd app
git checkout main
npm ci                 # includes the UI5 tooling needed for the next step
npm run build:ui5      # SAPUI5 1.136.24 into gen/ui5, about 7 minutes (D-021)
cp .env.example .env   # then edit .env, see below
chmod 600 .env
exit
```

The repository is private: clone with a deploy key or a personal access token of your own.

Settings in `/opt/prototype/app/.env`:
- `SAP_AI_MODE=prepared`, or `live` with `OPENAI_API_KEY` and `OPENAI_MODEL`.
- `MCP_KEY_ANNA=…` and the other users that the agent may act as. Long random values, for example from `openssl rand -hex 32`. Leave a user's key empty to refuse that user through MCP.

## 4. Run it as a service

`/etc/systemd/system/prototype.service`:

```ini
[Unit]
Description=AI procurement prototype (simulated data)
After=network.target

[Service]
User=prototype
WorkingDirectory=/opt/prototype/app
ExecStart=/usr/bin/npx cds serve --port 4004
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now prototype
sudo journalctl -u prototype -f     # wait for "server listening"
curl -I http://127.0.0.1:4004/launchpad.html
```

Use `cds serve`, not `npm start`: `npm start` runs `cds watch`, which restarts the service on every file change.

CAP listens on every network interface (`app.listen(port)` in `@sap/cds/server.js`, no host setting), so port 4004 would be reachable from outside without nginx and its address list. Close it with the firewall, which is required:

```sh
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status          # 4004 must not be listed
```

## 5. nginx with HTTPS

`/etc/nginx/sites-available/prototype`:

```nginx
server {
    listen 80;
    server_name demo.example.com;

    # Common to all locations
    proxy_http_version 1.1;
    proxy_set_header Host              $host;
    proxy_set_header X-Forwarded-Host  $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_read_timeout 120s;          # answers with tools may take a while (S14)

    # MCP adapter: open to everyone, protected by the keys in .env
    location /mcp {
        proxy_pass http://127.0.0.1:4004;
        proxy_buffering off;          # streamable HTTP
    }

    # Everything else: the apps, only from your addresses
    location / {
        allow 203.0.113.10;           # your office or home address
        # allow 198.51.100.0/24;      # more addresses or networks
        deny all;
        proxy_pass http://127.0.0.1:4004;
    }
}
```

```sh
sudo ln -s /etc/nginx/sites-available/prototype /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d demo.example.com    # adds HTTPS and the redirect from http
```

The MCP adapter builds the links in its results from `X-Forwarded-Proto` and `X-Forwarded-Host` (`srv/mcp/adapter.js`). With the headers above, the links point to `https://demo.example.com/…`. For the link to open, the browser must come from an allowed address.

With Tailscale instead of an address list: install Tailscale on the server and on the presenter's computer, replace the `allow` line with `allow 100.64.0.0/10;`, and open the apps through the Tailscale name of the server. Copilot Studio still reaches `/mcp` through the public name.

## 6. Use it

- Apps: `https://demo.example.com/launchpad.html`. The browser asks for a user. Enter a demo user, for example `anna`, with an empty password. For another user, use a private window or clear the site data.
- Copilot Studio: runbook section 12, "With a Copilot Studio agent". Use `https://demo.example.com/mcp` as the server URL instead of the tunnel; no tunnel is needed.
- Start state before a demo: `sudo systemctl restart prototype`, or, without a restart, `cd /opt/prototype/app && sudo -u prototype npm run reset` on the server (the reset of slice S12 calls only `localhost`).

## 7. Update to a new version

```sh
sudo -u prototype -s /bin/bash -c 'cd /opt/prototype/app && git pull && npm ci'
sudo systemctl restart prototype
```

Run `npm run build:ui5` again only if the SAPUI5 version changes (D-021).

## 8. What this guide does not cover

- Real sign-in (SAP IAS, OAuth or token exchange, F13). With mocked sign-in the server must stay closed to others.
- SAP BTP, Cloud Foundry or Kyma.
- Backups: the data is in memory and is meant to be reset.
- Monitoring beyond `journalctl`.
