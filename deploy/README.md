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

The first person to open the new library chooses **Teacher**, then **Create account**. Do that before you give out the address: anybody who can open it can register as a teacher, and any teacher can approve students or press **Full reset**. On the open internet, set `TEACHER_INVITE` to a secret word: teachers must then type it to register.

Only trust a certificate from your own school's server. Whoever holds its key could imitate other sites to that device, so keep the server in a locked room.

## On Render's free plan

[`render.yaml`](../render.yaml) describes everything Render needs.

1. Sign up at [render.com](https://render.com) and connect the GitHub account that holds this project.
2. Open **New → Blueprint** and choose this repository.
3. Render asks for `TEACHER_INVITE`. Make up a secret word. Teachers must type it to register, so that a stranger with the link cannot.
4. Press **Apply**. When it is live, the address is shown at the top of the `pustaka` service.

What the free plan means:

- After 15 minutes without a visitor it sleeps. The next visit takes about a minute. Open it before you present.
- **The free database stops 30 days after it is made, and is deleted 14 days later, with every account and upload.** To keep going, move to a paid database, or set `DATABASE_URL` to a PostgreSQL server elsewhere.
- The database holds 1 GB, uploads included. Keep videos short.
- The processor is small, so logging in is slower than on a laptop.

## On your own server on the internet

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
