# Deploy: Belajar Bahasa

> Sumber kebenaran operasional: `home-server/guides/docker-laravel-a10.md`,
> `guides/port-allocation.md`, `guides/project-deploy-template.md` (A0), `AGENTS.md`.
> File ini hanya fakta project.

## Identitas

| | |
|---|---|
| Slug | `belajar-bahasa` |
| Repo | `https://github.com/mharits197/belajar-bahasa` branch `main` |
| Stack | Next.js 16.5.3 static export (`out/`) + nginx |
| Image app | `belajar-bahasa:local` (build lokal dari `Dockerfile`) |
| Network docker | `belajar-bahasa` |

## Versi runtime

Diverifikasi pada **2026-12-19** dari sumber resmi (npm registry, Docker Hub).

| Komponen | Tag image | Versi aktual | Catatan |
|---|---|---|---|
| Build | `node:24-alpine` | Node 24.18.0 | hanya stage build, tidak ikut runtime |
| Web server | `nginx:1.30-alpine` | 1.30 | sama dengan `md-for-all`; cek tag terbaru saat deploy |
| Next.js | — | 16.5.3 | di-pin di `package.json` |
| React | — | 19.3.1 | |

Tidak ada database, PHP, maupun runtime Node di produksi.

## Target

| | |
|---|---|
| Server | A10 `harits@192.168.18.11` (fallback Tailscale `100.104.151.24`) |
| Path repo di server | `/home/harits/belajar-bahasa` |
| Domain | `belajar.harits.web.id` |
| Zone Cloudflare | `harits.web.id` |
| Port host | `127.0.0.1:8085` -> container `:8080` |
| Tunnel | `a10-homelab` `fe53b497-3d4d-422a-a311-294feba2e513` |

## Container

| Container | Image | Peran | mem_limit |
|---|---|---|---|
| `belajar-bahasa` | `belajar-bahasa:local` | nginx menyajikan `out/` | 64m |

Hardening: `read_only: true` + tmpfs (`/var/cache/nginx`, `/var/run`, `/tmp`),
`cap_drop: [ALL]` + `cap_add: [CHOWN, DAC_OVERRIDE, SETGID, SETUID]`,
`no-new-privileges`, log rotation, healthcheck `wget http://127.0.0.1:8080/`.

## Data (di luar repo)

Tidak ada. Situs statis: tidak ada volume, tidak ada data runtime, tidak ada backup
yang perlu dijadwalkan. Sumber kebenaran = repo git.

## Env

Tidak ada variabel environment. Tidak ada secret.

## Database

Tidak ada.

## Tunnel & DNS

Ingress di repo `home-server/stack/a10/cloudflared/config.yml` **dan**
`/etc/cloudflared/config.yml`: keduanya harus sama.

```yaml
  - hostname: belajar.harits.web.id
    service: http://localhost:8085
```

```bash
sudo install -m 600 stack/a10/cloudflared/config.yml /etc/cloudflared/config.yml
sudo systemctl restart cloudflared
TUNNEL_ORIGIN_CERT=$HOME/.cloudflared/cert.pem cloudflared tunnel route dns a10-homelab belajar.harits.web.id
```

Restart cloudflared memutus semua hostname beberapa detik. Halaman publik ini tidak
punya panel admin/login, jadi tidak perlu Cloudflare Access.

## Operasional

```bash
cd ~/belajar-bahasa
bash deploy.sh --pull     # git pull + build --pull + up -d + cek 200
bash deploy.sh            # build + up -d + cek 200
bash deploy.sh --status   # container + curl kode HTTP
bash deploy.sh --logs
docker compose ps
```

## Rollback

```bash
git switch --detach <sha-lama> && bash deploy.sh
# setelah selesai: git switch main sebelum git pull berikutnya
```

Tidak ada migrasi atau data yang perlu dipulihkan: rollback kode = rollback penuh.

## Dilarang

- `docker compose down -v`, `docker system prune --volumes`
- publish port ke `0.0.0.0`, port 80/443
- `:latest` untuk image produksi, `privileged: true`, mount `docker.sock`
- menaruh secret di repo (tidak ada secret yang dibutuhkan)

## Selesai bila

- [ ] `https://belajar.harits.web.id/` -> 200
- [ ] `https://belajar.harits.web.id/ja/` menampilkan peta kurikulum
- [ ] `docker compose ps` healthy
- [ ] log 2 menit terakhir tanpa error
- [ ] hostname lain (`foto`, `files`, `film`, `dn`, `smpalfalah`) tetap 200
- [ ] `home-server/guides/port-allocation.md` mencatat port 8085
