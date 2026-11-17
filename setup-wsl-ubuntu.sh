#!/usr/bin/env bash
# ==============================================================================
# Bootstrap & Auto-Installer Penuh untuk WSL2 Ubuntu 24.04 Baru (Dari Nol)
# Aplikasi : Penilaian Kompetensi — Assessment Center (v1.0.0)
# Target   : https://asesmen-penilaian.arindra.online (Cloudflare Tunnel)
#
# Cara jalankan di WSL Ubuntu 24.04 yang baru dibuat:
#   curl -fsSL https://raw.githubusercontent.com/wendraalqassam/asesmen-kompetensi/main/setup-wsl-ubuntu.sh -o ~/setup-wsl-ubuntu.sh
#   chmod +x ~/setup-wsl-ubuntu.sh
#   ~/setup-wsl-ubuntu.sh
# ==============================================================================
set -uo pipefail

REPO_URL="https://github.com/wendraalqassam/asesmen-kompetensi.git"
TARGET_DIR="$HOME/asesmen-kompetensi"
DEFAULT_DOMAIN="asesmen-penilaian.arindra.online"
DEFAULT_APP_URL="https://${DEFAULT_DOMAIN}"
DEFAULT_APP_PORT="3100"
DEFAULT_HTTP_PORT="8080"
DEFAULT_HTTPS_PORT="8443"

# Warna output
C_RESET='\033[0m'
C_RED='\033[0;31m'
C_GREEN='\033[0;32m'
C_YELLOW='\033[0;33m'
C_BLUE='\033[0;34m'
C_BOLD='\033[1m'

info()  { printf "${C_BLUE}[INFO]${C_RESET} %s\n" "$*"; }
ok()    { printf "${C_GREEN}[ OK ]${C_RESET} %s\n" "$*"; }
warn()  { printf "${C_YELLOW}[WARN]${C_RESET} %s\n" "$*"; }
gagal() { printf "${C_RED}[FAIL]${C_RESET} %s\n" "$*" >&2; }
judul() { printf "\n${C_BOLD}==================================================================${C_RESET}\n${C_BOLD}  %s${C_RESET}\n${C_BOLD}==================================================================${C_RESET}\n" "$*"; }

# Pastikan bukan dijalankan sebagai root langsung agar $HOME mengarah ke user biasa
if [ "${EUID:-$(id -u)}" -eq 0 ] && [ -n "${SUDO_USER:-}" ]; then
  TARGET_DIR="/home/${SUDO_USER}/asesmen-kompetensi"
fi

# Helper jalankan docker (otomatis pakai sudo jika grup docker belum aktif di sesi login saat ini)
DOCKER_CMD="docker"
DC_CMD="docker compose"
tentukan_docker_cmd() {
  if docker info >/dev/null 2>&1; then
    DOCKER_CMD="docker"
    DC_CMD="docker compose"
  elif sudo docker info >/dev/null 2>&1; then
    DOCKER_CMD="sudo docker"
    DC_CMD="sudo docker compose"
  else
    return 1
  fi
}

# Helper baca/tulis .env
env_get() {
  local file="$1" key="$2"
  [ -f "$file" ] || return 0
  awk -v k="$key" -F= '$1==k{sub(/^[^=]*=/,""); print; exit}' "$file"
}

env_set() {
  local file="$1" key="$2" val="$3"
  touch "$file"
  chmod 600 "$file" 2>/dev/null || true
  if grep -qE "^${key}=" "$file" 2>/dev/null; then
    AWK_KEY="$key" AWK_VAL="$val" awk -F= 'BEGIN{OFS="="; k=ENVIRON["AWK_KEY"]; v=ENVIRON["AWK_VAL"]} $1==k{print k,v; next} {print}' "$file" > "$file.tmp" && mv "$file.tmp" "$file"
    chmod 600 "$file" 2>/dev/null || true
  else
    printf '%s=%s\n' "$key" "$val" >> "$file"
  fi
}

# ==============================================================================
# TAHAP 1: Cek WSL & Systemd + Paket Dasar Ubuntu 24.04
# ==============================================================================
judul "1/6 — Memeriksa Sistem Ubuntu 24.04 & Paket Dasar"

if [ "$(ps -p 1 -o comm= 2>/dev/null)" != "systemd" ]; then
  warn "Systemd belum aktif di sesi WSL ini."
  info "Mengaktifkan systemd di /etc/wsl.conf..."
  if ! grep -q "systemd=true" /etc/wsl.conf 2>/dev/null; then
    printf "\n[boot]\nsystemd=true\n" | sudo tee -a /etc/wsl.conf >/dev/null
  fi
  warn "PENTING: Agar systemd aktif, silakan buka PowerShell Windows lalu jalankan:"
  warn "  wsl --shutdown"
  warn "Setelah itu buka kembali Ubuntu 24.04 dan jalankan ulang script ini."
  read -r -p "Tekan Enter jika tetap ingin lanjut tanpa systemd, atau Ctrl+C untuk restart WSL dulu: " _ </dev/tty
fi

info "Memperbarui indeks paket Ubuntu & menginstal paket dasar (git, curl, ca-certificates, gnupg, openssl)..."
sudo apt-get update -y
sudo apt-get install -y git curl ca-certificates gnupg lsb-release openssl
ok "Paket dasar Ubuntu siap."

# ==============================================================================
# TAHAP 2: Instalasi / Verifikasi Docker Engine & Docker Compose v2
# ==============================================================================
judul "2/6 — Memeriksa & Menginstal Docker Engine"

if command -v docker >/dev/null 2>&1 && tentukan_docker_cmd; then
  ok "Docker & Docker Compose sudah aktif ($($DOCKER_CMD --version))."
else
  info "Docker belum ditemukan atau belum berjalan. Menginstal Docker Engine resmi..."
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "${SUDO_USER:-$USER}" || true

  if [ "$(ps -p 1 -o comm= 2>/dev/null)" = "systemd" ]; then
    sudo systemctl enable --now docker
  else
    sudo service docker start || true
  fi

  sleep 3
  if ! tentukan_docker_cmd; then
    gagal "Docker daemon gagal dijalankan. Pastikan fitur Virtualization / WSL2 aktif di Windows."
    exit 1
  fi
  ok "Docker Engine & Compose v2 berhasil diinstal dan dijalankan."
fi

# ==============================================================================
# TAHAP 3: Instalasi Cloudflared (Cloudflare Tunnel)
# ==============================================================================
judul "3/6 — Memeriksa & Menginstal Cloudflared"

if command -v cloudflared >/dev/null 2>&1; then
  ok "cloudflared sudah terpasang ($(cloudflared --version))."
else
  info "Menginstal cloudflared dari repository resmi Cloudflare..."
  sudo mkdir -p --mode=0755 /usr/share/keyrings
  curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
  echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' | sudo tee /etc/apt/sources.list.d/cloudflared.list >/dev/null
  sudo apt-get update -y
  sudo apt-get install -y cloudflared
  ok "cloudflared berhasil terpasang ($(cloudflared --version))."
fi

# ==============================================================================
# TAHAP 4: Clone Repository ke Home Linux WSL (~/asesmen-kompetensi)
# ==============================================================================
judul "4/6 — Menyiapkan Repository Aplikasi di $TARGET_DIR"

git config --global core.autocrlf input

if [ -d "$TARGET_DIR/.git" ]; then
  info "Folder $TARGET_DIR sudah ada — menarik pembaruan terbaru (git pull)..."
  cd "$TARGET_DIR"
  git pull --ff-only || warn "Gagal git pull otomatis, menggunakan kode lokal yang ada."
else
  info "Mengunduh repository dari $REPO_URL ke $TARGET_DIR..."
  git clone "$REPO_URL" "$TARGET_DIR" || { gagal "Gagal clone repository."; exit 1; }
  cd "$TARGET_DIR"
fi

chmod +x "$TARGET_DIR/install.sh"
ok "Repository siap di $TARGET_DIR."

# ==============================================================================
# TAHAP 5: Konfigurasi .env, Kunci Keamanan & Deploy Container v1.0.0
# ==============================================================================
judul "5/6 — Konfigurasi Environment (.env) & Deploy Container Docker"

ENV_FILE="$TARGET_DIR/.env"
if [ ! -f "$ENV_FILE" ]; then
  cp "$TARGET_DIR/.env.example" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  ok "File .env dibuat dari .env.example."
fi

echo
read -r -p "Domain publik aplikasi [${DEFAULT_DOMAIN}]: " input_domain </dev/tty
DOMAIN="${input_domain:-$DEFAULT_DOMAIN}"
DOMAIN="${DOMAIN#https://}"
DOMAIN="${DOMAIN#http://}"
DOMAIN="${DOMAIN%%/*}"
APP_URL="https://${DOMAIN}"

read -r -p "Email Super Admin [superadmin@jpt.local]: " input_email </dev/tty
SUPER_EMAIL="${input_email:-superadmin@jpt.local}"

PassDefault="$(openssl rand -hex 8)"
read -r -p "Password Super Admin [Enter = pakai ${PassDefault}]: " input_pass </dev/tty
SUPER_PASS="${input_pass:-$PassDefault}"

read -r -p "Nama Super Admin [Super Admin]: " input_nama </dev/tty
SUPER_NAMA="${input_nama:-Super Admin}"

# Pastikan image node:24-alpine siap untuk generate kunci PASETO Ed25519
info "Menyiapkan image node:24-alpine untuk generator kunci kriptografi..."
$DOCKER_CMD pull node:24-alpine >/dev/null

if [ -z "$(env_get "$ENV_FILE" PASETO_LOCAL_KEY)" ]; then
  info "Generate PASETO_LOCAL_KEY..."
  env_set "$ENV_FILE" PASETO_LOCAL_KEY "$(openssl rand -hex 32)"
fi

if [ -z "$(env_get "$ENV_FILE" TTD_CERT_PASSPHRASE)" ]; then
  info "Generate TTD_CERT_PASSPHRASE..."
  env_set "$ENV_FILE" TTD_CERT_PASSPHRASE "$(openssl rand -hex 12)"
fi

if [ -z "$(env_get "$ENV_FILE" PASETO_SERVICE_SECRET_KEY)" ] || [ -z "$(env_get "$ENV_FILE" PASETO_SERVICE_PUBLIC_KEY)" ]; then
  info "Generate pasangan kunci Ed25519 PASETO_SERVICE_SECRET_KEY & PUBLIC_KEY..."
  OUT_PASETO="$($DOCKER_CMD run --rm node:24-alpine node -e "const c=require('crypto'),kp=c.generateKeyPairSync('ed25519'),priv=kp.privateKey.export({format:'der',type:'pkcs8'}).subarray(-32),pub=kp.publicKey.export({format:'der',type:'spki'}).subarray(-32);console.log('SECRET=k4.secret.'+Buffer.concat([priv,pub]).toString('base64url'));console.log('PUBLIC=k4.public.'+pub.toString('base64url'));")"
  SECRET_KEY="$(printf '%s\n' "$OUT_PASETO" | awk -F= '/^SECRET=/{print substr($0,8)}')"
  PUBLIC_KEY="$(printf '%s\n' "$OUT_PASETO" | awk -F= '/^PUBLIC=/{print substr($0,8)}')"
  if [ -n "$SECRET_KEY" ] && [ -n "$PUBLIC_KEY" ]; then
    env_set "$ENV_FILE" PASETO_SERVICE_SECRET_KEY "$SECRET_KEY"
    env_set "$ENV_FILE" PASETO_SERVICE_PUBLIC_KEY "$PUBLIC_KEY"
    ok "Keypair PASETO berhasil dibuat."
  else
    gagal "Gagal membuat keypair PASETO."
    exit 1
  fi
fi

# Set kredensial database & storage jika masih default
CUR_PG_PASS="$(env_get "$ENV_FILE" POSTGRES_PASSWORD)"
if [ -z "$CUR_PG_PASS" ] || [ "$CUR_PG_PASS" = "jpt_dev_password" ]; then
  NEW_PG_PASS="$(openssl rand -hex 12)"
  env_set "$ENV_FILE" POSTGRES_PASSWORD "$NEW_PG_PASS"
  env_set "$ENV_FILE" DATABASE_URL "\"postgresql://jpt:${NEW_PG_PASS}@localhost:5432/jpt_seleksi\""
fi

CUR_MINIO_PASS="$(env_get "$ENV_FILE" MINIO_ROOT_PASSWORD)"
if [ -z "$CUR_MINIO_PASS" ] || [ "$CUR_MINIO_PASS" = "minio_dev_password" ]; then
  NEW_MINIO_PASS="$(openssl rand -hex 12)"
  env_set "$ENV_FILE" MINIO_ROOT_PASSWORD "$NEW_MINIO_PASS"
  env_set "$ENV_FILE" MINIO_SECRET_KEY "$NEW_MINIO_PASS"
fi

# Set URL, Port, dan Super Admin
env_set "$ENV_FILE" APP_URL "$APP_URL"
env_set "$ENV_FILE" APP_PORT "$DEFAULT_APP_PORT"
env_set "$ENV_FILE" HTTP_PORT "$DEFAULT_HTTP_PORT"
env_set "$ENV_FILE" HTTPS_PORT "$DEFAULT_HTTPS_PORT"
env_set "$ENV_FILE" SUPER_ADMIN_EMAIL "$SUPER_EMAIL"
env_set "$ENV_FILE" SUPER_ADMIN_PASSWORD "$SUPER_PASS"
env_set "$ENV_FILE" SUPER_ADMIN_NAMA "$SUPER_NAMA"

# Buat folder certs & sertifikat TLS lokal nginx
mkdir -p "$TARGET_DIR/certs/nginx" "$TARGET_DIR/backups"
chmod 700 "$TARGET_DIR/certs" "$TARGET_DIR/backups"
if [ ! -f "$TARGET_DIR/certs/nginx/fullchain.pem" ] || [ ! -f "$TARGET_DIR/certs/nginx/privkey.pem" ]; then
  info "Membuat sertifikat TLS lokal untuk container nginx ($DOMAIN)..."
  openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
    -keyout "$TARGET_DIR/certs/nginx/privkey.pem" \
    -out "$TARGET_DIR/certs/nginx/fullchain.pem" \
    -subj "/CN=${DOMAIN}" \
    -addext "subjectAltName=DNS:${DOMAIN},DNS:localhost,IP:127.0.0.1" >/dev/null 2>&1
  ok "Sertifikat TLS lokal dibuat."
fi

info "Mem-build image Docker (app, notif-service, tooling) — mohon tunggu beberapa menit..."
$DC_CMD --profile tooling build || { gagal "Build Docker image gagal."; exit 1; }

if [ ! -f "$TARGET_DIR/certs/ttd-dev.p12" ]; then
  info "Membuat sertifikat Tanda Tangan Digital (certs/ttd-dev.p12)..."
  $DC_CMD --profile tooling run --rm tooling npm run buat-sertifikat-ttd || warn "Sertifikat TTD dilewati."
fi

info "Menjalankan seluruh container (postgres, redis, minio, notif-service, app, nginx)..."
$DC_CMD up -d || { gagal "Gagal menyalakan container Docker."; exit 1; }

info "Menunggu database PostgreSQL siap..."
N_WAIT=0
until $DC_CMD exec -T postgres pg_isready -U jpt >/dev/null 2>&1; do
  N_WAIT=$((N_WAIT + 1))
  if [ "$N_WAIT" -gt 30 ]; then
    gagal "PostgreSQL tidak merespons setelah 60 detik."
    exit 1
  fi
  sleep 2
done
ok "PostgreSQL siap."

info "Memastikan bucket MinIO (jpt-seleksi) tersedia..."
$DC_CMD --profile tooling run --rm tooling npm run init-bucket || $DC_CMD --profile tooling run --rm mc || warn "Gagal inisialisasi bucket MinIO."

info "Menjalankan migrasi skema database (prisma migrate deploy)..."
$DC_CMD --profile tooling run --rm tooling npx prisma migrate deploy || { gagal "Migrasi database gagal."; exit 1; }

info "Mengisi Master Data & membuat akun Super Admin (prisma db seed)..."
$DC_CMD --profile tooling run --rm tooling npx prisma db seed || warn "Seed selesai dengan peringatan."

ok "Seluruh container aplikasi v1.0.0 telah berjalan di port lokal :${DEFAULT_APP_PORT}!"

# ==============================================================================
# TAHAP 6: Konfigurasi Cloudflare Tunnel (https://asesmen-penilaian.arindra.online)
# ==============================================================================
judul "6/6 — Konfigurasi Cloudflare Tunnel (${APP_URL})"

echo "Pilih metode koneksi Cloudflare Tunnel:"
echo "  1) Pakai Token dari Cloudflare Zero Trust Dashboard (Paling Cepat)"
echo "  2) Login & Buat Tunnel via CLI (cloudflared tunnel login)"
echo "  3) Lewati dulu (konfigurasi manual nanti)"
read -r -p "Pilih [1/2/3, default=1]: " mode_cf </dev/tty
mode_cf="${mode_cf:-1}"

if [ "$mode_cf" = "1" ]; then
  echo
  info "Buka https://one.dash.cloudflare.com/ -> Networks -> Tunnels -> Create a tunnel"
  info "Atur Public Hostname: ${DOMAIN} -> HTTP -> localhost:${DEFAULT_APP_PORT}"
  read -r -p "Masukkan Token Cloudflare Tunnel (eyJh...): " cf_token </dev/tty
  cf_token="$(printf '%s' "$cf_token" | sed 's/.*service install //; s/[[:space:]]//g')"
  if [ -n "$cf_token" ]; then
    sudo cloudflared service uninstall >/dev/null 2>&1 || true
    sudo cloudflared service install "$cf_token"
    sudo systemctl enable --now cloudflared
    ok "Cloudflare Tunnel service berhasil diinstal dan dijalankan!"
  else
    warn "Token kosong — silakan jalankan nanti: sudo cloudflared service install <TOKEN>"
  fi
elif [ "$mode_cf" = "2" ]; then
  echo
  info "Silakan buka URL yang muncul di bawah ini pada browser untuk otorisasi domain arindra.online:"
  cloudflared tunnel login
  TUNNEL_NAME="asesmen-penilaian"
  info "Membuat tunnel '${TUNNEL_NAME}'..."
  cloudflared tunnel create "$TUNNEL_NAME" || true
  TUNNEL_ID="$(cloudflared tunnel list | awk -v n="$TUNNEL_NAME" '$2==n {print $1; exit}')"
  if [ -n "$TUNNEL_ID" ]; then
    info "Mendaftarkan DNS ${DOMAIN} ke tunnel ${TUNNEL_ID}..."
    cloudflared tunnel route dns -f "$TUNNEL_NAME" "$DOMAIN"
    mkdir -p "$HOME/.cloudflared"
    cat <<EOF > "$HOME/.cloudflared/config.yml"
tunnel: ${TUNNEL_ID}
credentials-file: ${HOME}/.cloudflared/${TUNNEL_ID}.json

ingress:
  - hostname: ${DOMAIN}
    service: http://localhost:${DEFAULT_APP_PORT}
  - service: http_status:404
EOF
    sudo cloudflared --config "$HOME/.cloudflared/config.yml" service install || true
    sudo systemctl enable --now cloudflared
    ok "Cloudflare Tunnel (${DOMAIN} -> localhost:${DEFAULT_APP_PORT}) aktif sebagai service!"
  else
    warn "Gagal mendapatkan TUNNEL_ID otomatis. Cek dengan: cloudflared tunnel list"
  fi
else
  info "Konfigurasi Cloudflare Tunnel dilewati."
fi

# ==============================================================================
# RINGKASAN AKHIR
# ==============================================================================
judul "INSTALASI SELESAI (v1.0.0)"
echo "  Lokasi Proyek        : $TARGET_DIR"
echo "  URL Publik           : $APP_URL"
echo "  URL Lokal (WSL)      : http://localhost:${DEFAULT_APP_PORT}"
echo "  Email Super Admin    : $SUPER_EMAIL"
echo "  Password Super Admin : $SUPER_PASS"
echo
echo "Perintah pengelolaan selanjutnya (di folder $TARGET_DIR):"
echo "  ./install.sh --status   # Cek status & kesehatan semua container"
echo "  ./install.sh --start    # Nyalakan semua container"
echo "  ./install.sh --stop     # Hentikan semua container"
echo "  ./install.sh --restart  # Restart semua container"
echo "  ./install.sh --app      # Rebuild container app setelah git pull"
echo
warn "SIMPAN Email & Password Super Admin di atas sekarang!"
