# Putting Pustaka in a school

> The https configuration here was tested on Windows with the real Caddy program. The Docker files and the Raspberry Pi steps have **not** been run yet, because neither was available during development. Try them before the day you need them.

## What you need

- A computer that stays on: any PC, or a Raspberry Pi 4 or 5 with 4 GB and a 64-bit system
- [Docker](https://docs.docker.com/engine/install/)
- A Wi-Fi router. It does not need internet
- A fixed address for the computer, such as `192.168.1.50`. Reserve it in the router's DHCP settings

## Start

```
git clone https://github.com/Shamanth-R2708/Community_project_sem_3.git
cd Community_project_sem_3
cp .env.example deploy/.env
```

Fill in `deploy/.env`: the address and a database password. Then:

```
docker compose -f deploy/compose.yml up -d --build
```

The first start needs internet to download the parts. After that the school server never needs it.

## Prepare each tablet or PC, once

A school network has no public name, so the server makes its own certificate and each device must be told to trust it.

1. Join the school Wi-Fi and open `http://192.168.1.50/school.crt`.
2. Install the file.
   - **Android**: Settings, search for "CA certificate", Install anyway, choose the file.
   - **Windows**: open the file, Install Certificate, Local Machine, "Place all certificates in the following store", Trusted Root Certification Authorities.
3. Open `https://192.168.1.50`. There should be no warning.
4. In the browser menu choose **Install app** or **Add to Home screen**.

Without this step the library still opens at the plain `http` address of the server if you publish one, but nothing works offline, and the app says so.

The first person to open the new library chooses **Teacher**, then **Create account**. Do that before you give out the address: anybody who can open it can register as a teacher, and any teacher can approve students or press **Full reset**. Do not put it on the open internet without thinking about that.

Only trust a certificate from your own school's server. Whoever holds its key could imitate other sites to that device, so keep the server in a locked room.

## On the internet instead

Point a name at the server, then set `SITE=library.example.org` and `CADDYFILE=Caddyfile.public`. Caddy gets a public certificate by itself and devices need no preparation.

## Look after it

- **Back up** every week, onto a drive that leaves the room:
  ```
  docker compose -f deploy/compose.yml exec db pg_dump -U pustaka pustaka > backup.sql
  docker compose -f deploy/compose.yml cp app:/data ./backup-files
  ```
  `backup-files` holds the uploaded files and the key that signs logins. Keep it private.
- **Update**: `git pull`, then the start command again. Devices offer the new version by themselves.
- **Power cuts**: the services start again on their own, and work done on the devices waits there until they do.

## Without Docker

`npm install`, then `npm start`, runs everything in one process with the built-in database. This suits one small school. For offline use on other devices, run Caddy in front:

```
SITE=192.168.1.50 caddy run --config deploy/Caddyfile.lan --adapter caddyfile
```

Start Pustaka with `HTTPS=1` and `TRUST_PROXY=1` when you do.
