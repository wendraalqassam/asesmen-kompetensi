#!/usr/bin/env bash
# Installer & pengelola deployment Docker — Aplikasi Seleksi JPT (v1.0.0).
#
# Mendukung Linux Server (Docker Engine + Compose v2) maupun macOS (Docker Desktop).
#
# Cara pakai interaktif:
#   ./install.sh
#
# Cara pakai langsung (CLI non-interaktif):
#   ./install.sh --setup      # Setup awal (.env, kunci PASETO, sertifikat)
#   ./install.sh --deploy     # Build & jalankan seluruh stack Docker (v1.0.0)
#   ./install.sh --app        # Build & jalankan container App (Next.js production) di Docker
#   ./install.sh --start      # Start semua container
#   ./install.sh --stop       # Stop semua container
#   ./install.sh --restart    # Restart semua container
#   ./install.sh --status     # Cek status & kesehatan container
#   ./install.sh --backup     # Backup lengkap (DB + MinIO + certs + .env)
#   ./install.sh --restore    # Restore dari file backup (opsional: [nama_file])
set -uo pipefail

APP_VERSION="1.0.0"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

ENV_FILE="$ROOT_DIR/.env"
ENV_EXAMPLE="$ROOT_DIR/.env.example"
BACKUP_DIR="$ROOT_DIR/backups"
DC="docker compose"

# Helper timeout lintas OS (Linux punya `timeout`, macOS standar tidak punya `timeout`)
run_timeout() {
  local durasi="$1"
  shift
  if command -v timeout >/dev/null 2>&1; then
    timeout "$durasi" "$@"
  elif command -v gtimeout >/dev/null 2>&1; then
    gtimeout "$durasi" "$@"
  else
    "$@"
  fi
}

# ===== Output helpers =====
C_RESET='\033[0m'; C_RED='\033[0;31m'; C_GREEN='\033[0;32m'; C_YELLOW='\033[0;33m'; C_BLUE='\033[0;34m'; C_BOLD='\033[1m'
info()  { printf "${C_BLUE}[i]${C_RESET} %s\n" "$*"; }
ok()    { printf "${C_GREEN}[v]${C_RESET} %s\n" "$*"; }
warn()  { printf "${C_YELLOW}[!]${C_RESET} %s\n" "$*"; }
gagal() { printf "${C_RED}[x]${C_RESET} %s\n" "$*" >&2; }
judul() { printf "\n${C_BOLD}== %s ==${C_RESET}\n" "$*"; }
tekan_enter() { read -r -p "Tekan Enter utk lanjut..." _; }

# ===== .env helpers (aman utk value dgn karakter spesial — tanpa sed) =====
env_get() {
  [ -f "$ENV_FILE" ] || return 0
  awk -v k="$1" -F= '$1==k{sub(/^[^=]*=/,""); print; exit}' "$ENV_FILE"
}

env_set() {
  # Pakai ENVIRON (bukan awk -v) supaya value dgn backslash/&/$/kutip tidak
  # diproses sbg escape sequence oleh awk — aman utk password/kunci acak apa pun.
  local key="$1" val="$2"
  touch "$ENV_FILE"
  chmod 600 "$ENV_FILE" 2>/dev/null # berisi kunci PASETO & password DB — jangan world-readable
  if grep -qE "^${key}=" "$ENV_FILE" 2>/dev/null; then
    AWK_KEY="$key" AWK_VAL="$val" awk -F= 'BEGIN{OFS="="; k=ENVIRON["AWK_KEY"]; v=ENVIRON["AWK_VAL"]} $1==k{print k,v; next} {print}' "$ENV_FILE" > "$ENV_FILE.tmp" && mv "$ENV_FILE.tmp" "$ENV_FILE"
    chmod 600 "$ENV_FILE" 2>/dev/null # `mv` dari .tmp bisa mewarisi umask default, pastikan tetap 600
  else
    printf '%s=%s\n' "$key" "$val" >> "$ENV_FILE"
  fi
}

env_kosong() {
  local v; v="$(env_get "$1")"
  [ -z "$v" ]
}

# ===== Prasyarat =====
# return 1 (bukan exit) supaya menu utama tetap hidup kalau prasyarat gagal —
# user bisa perbaiki (mis. jalankan installer resmi Docker) lalu coba lagi
# tanpa keluar dari script.
cek_prasyarat() {
  # Peringatan khusus WSL bila di-clone di /mnt/c (filesystem Windows NTFS)
  if grep -qi microsoft /proc/version 2>/dev/null; then
    case "$ROOT_DIR" in
      /mnt/*)
        warn "Terdeteksi berjalan di WSL pada folder Windows ($ROOT_DIR)."
        warn "Sangat disarankan memindahkan folder proyek ke home Linux WSL (mis. ~/asesmen-kompetensi)"
        warn "agar permission database PostgreSQL (./data/postgres) tidak bermasalah di NTFS."
        ;;
    esac
  fi

  if ! command -v docker >/dev/null 2>&1; then
    gagal "Docker Engine tidak ditemukan di server ini."
    warn "Install resmi (Ubuntu/Debian dkk.), jalankan sbg root atau user dgn sudo:"
    warn "  curl -fsSL https://get.docker.com | sh"
    warn "Lalu tambahkan user Anda ke grup docker supaya tak perlu sudo tiap perintah:"
    warn "  sudo usermod -aG docker \$USER   (logout/login ulang SSH setelahnya)"
    return 1
  fi
  if ! docker compose version >/dev/null 2>&1; then
    gagal "Docker Compose plugin (v2, perintah 'docker compose') tidak ditemukan."
    warn "Kalau Docker terpasang via get.docker.com, plugin ini biasanya sudah ikut."
    warn "Kalau belum: sudo apt-get update && sudo apt-get install docker-compose-plugin"
    return 1
  fi
  if ! docker info >/dev/null 2>&1; then
    gagal "Docker daemon tidak bisa diakses."
    warn "Kemungkinan: (1) service docker belum jalan — cek: sudo systemctl status docker"
    warn "             (2) user ini belum di grup 'docker' — lihat pesan di atas kalau baru ditambahkan,"
    warn "                 wajib logout/login SSH ulang dulu supaya keanggotaan grup aktif."
    return 1
  fi
}

# ===== Generator sekali-pakai lewat container (tidak butuh Node di host) =====
# Cek DNS & konektivitas ke registry SEBELUM docker pull — supaya kalau ada
# masalah jaringan (DNS server rusak, firewall, dsb.), gagal cepat (<15
# detik) dgn pesan jelas, bukan menggantung lama di "Pulling fs layer" tanpa
# keterangan sama sekali.
cek_konektivitas_registry() {
  if ! command -v curl >/dev/null 2>&1; then
    warn "curl tidak ditemukan — lewati pre-flight check konektivitas (kalau pull macet, cek jaringan manual)."
    return 0
  fi

  info "Cek koneksi & DNS ke Docker Hub..."

  if command -v getent >/dev/null 2>&1 && ! getent hosts registry-1.docker.io >/dev/null 2>&1; then
    gagal "DNS gagal me-resolve 'registry-1.docker.io'."
    warn "Kemungkinan: DNS server ini bermasalah, atau firewall memblokir. Cek: cat /etc/resolv.conf, coba 'ping 8.8.8.8' (konektivitas dasar) lalu 'ping registry-1.docker.io' (khusus DNS)."
    return 1
  fi

  local curl_err
  if ! curl_err="$(curl -sS -o /dev/null --connect-timeout 8 --max-time 15 "https://registry-1.docker.io/v2/" 2>&1)"; then
    gagal "Tidak bisa menjangkau registry-1.docker.io: $curl_err"
    warn "Coba: cek koneksi internet server ini, cek proxy korporat (docker butuh HTTP_PROXY/HTTPS_PROXY di /etc/systemd/system/docker.service.d/ kalau di belakang proxy), atau firewall keluar (outbound) yang memblokir Docker Hub."
    return 1
  fi
  ok "Koneksi ke Docker Hub OK."
}

cek_konektivitas_npm() {
  if ! command -v curl >/dev/null 2>&1; then
    return 0
  fi
  local curl_err
  if ! curl_err="$(curl -sS -o /dev/null --connect-timeout 8 --max-time 15 "https://registry.npmjs.org/" 2>&1)"; then
    gagal "Tidak bisa menjangkau registry.npmjs.org: $curl_err"
    warn "Paket 'paseto' butuh akses ke npm registry. Coba: cek koneksi internet server ini, atau proxy npm korporat (npm config set proxy ...)."
    return 1
  fi
}

# Variabel yang WAJIB terisi (docker-compose pakai \${VAR:?wajib di-set} utk
# ini — kalau kosong, `docker compose build/up` gagal dgn error interpolasi
# yang membingungkan). Dicek di akhir Setup Awal & di awal Build & Jalankan
# supaya kegagalan generate (mis. krn jaringan) tidak pernah lolos diam-diam.
VAR_WAJIB=(PASETO_LOCAL_KEY PASETO_SERVICE_SECRET_KEY PASETO_SERVICE_PUBLIC_KEY TTD_CERT_PASSPHRASE)

validasi_env_wajib() {
  local kurang=() k
  for k in "${VAR_WAJIB[@]}"; do
    env_kosong "$k" && kurang+=("$k")
  done
  if [ "${#kurang[@]}" -gt 0 ]; then
    gagal "Variabel wajib berikut masih KOSONG di .env: ${kurang[*]}"
    warn "docker compose build/up akan gagal sampai ini terisi. Jalankan menu 1 (Setup Awal) lagi setelah koneksi internet/Docker Hub/npm registry normal."
    return 1
  fi
  ok "Semua variabel wajib sudah terisi."
}

# Stderr SENGAJA tidak disembunyikan — itu tempat `docker` menampilkan progress
# pull image (bisa makan waktu di percobaan pertama). timeout mencegah skrip
# menggantung selamanya kalau memang ada masalah jaringan/registry.
# PENTING: dipanggil sbg statement biasa (bukan di dalam gen_hex32/gen_paseto_keypair)
# krn pemanggilnya membungkus fungsi itu dgn "$(...)" — kalau pesan info() dicetak
# dari DALAM fungsi yg di-capture, pesannya ikut ketelan, tidak muncul di layar.
pastikan_image_node() {
  if ! docker image inspect node:24-alpine >/dev/null 2>&1; then
    cek_konektivitas_registry || return 1
    info "Image node:24-alpine belum ada di lokal — mengunduh (~150MB, sekali saja)..."
    run_timeout 300 docker pull node:24-alpine || { gagal "Gagal mengunduh image node:24-alpine (cek koneksi internet Docker)."; return 1; }
  fi
}

gen_hex32() {
  run_timeout 60 docker run --rm node:24-alpine node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
}

gen_paseto_keypair() {
  # Output: dua baris — SECRET=k4.secret..., PUBLIC=k4.public...
  # Menggunakan modul crypto bawaan Node.js (Ed25519 PASERK v4) sehingga instan
  # dan tidak bergantung pada unduhan paket npm eksternal.
  run_timeout 60 docker run --rm node:24-alpine node -e \
    "const c=require('crypto'),kp=c.generateKeyPairSync('ed25519'),priv=kp.privateKey.export({format:'der',type:'pkcs8'}).subarray(-32),pub=kp.publicKey.export({format:'der',type:'spki'}).subarray(-32);console.log('SECRET=k4.secret.'+Buffer.concat([priv,pub]).toString('base64url'));console.log('PUBLIC=k4.public.'+pub.toString('base64url'));"
}

# ===== Setup awal =====
setup_awal() {
  judul "Setup Awal"
  cek_prasyarat || return 1
  ok "Docker & Docker Compose terdeteksi."

  pastikan_image_node || return 1

  if [ ! -f "$ENV_FILE" ]; then
    cp "$ENV_EXAMPLE" "$ENV_FILE"
    chmod 600 "$ENV_FILE" 2>/dev/null # berisi kunci PASETO & password DB — jangan world-readable
    ok ".env dibuat dari .env.example"
  else
    chmod 600 "$ENV_FILE" 2>/dev/null # perbaiki permission kalau file lama dibuat sblm proteksi ini ada
    info ".env sudah ada — nilai yang sudah diisi tidak akan ditimpa."
  fi

  if env_kosong TZ; then
    env_set TZ "Asia/Jakarta"
    ok "Zona waktu (TZ) disetel ke Asia/Jakarta (WIB)."
  fi

  local ringkasan=()

  # 4 variabel di bawah ini WAJIB (docker-compose pakai ${VAR:?wajib di-set}) —
  # kalau kosong, build/up pasti gagal. Jadi di-retry (bukan cuma dicoba
  # sekali lalu nyerah dgn 1 baris warning yg gampang kelewat dibaca).
  if env_kosong PASETO_LOCAL_KEY; then
    info "Generate PASETO_LOCAL_KEY..."
    local v="" percobaan=0
    while [ -z "$v" ] && [ "$percobaan" -lt 3 ]; do
      percobaan=$((percobaan + 1))
      v="$(gen_hex32)"
      if [ -z "$v" ] && [ "$percobaan" -lt 3 ]; then warn "Percobaan $percobaan gagal, coba lagi..."; sleep 2; fi
    done
    if [ -n "$v" ]; then
      env_set PASETO_LOCAL_KEY "$v"
      ringkasan+=("PASETO_LOCAL_KEY: dibuat")
    else
      gagal "Gagal generate PASETO_LOCAL_KEY setelah 3 percobaan (cek koneksi Docker Hub)."
    fi
  fi

  if env_kosong TTD_CERT_PASSPHRASE; then
    info "Generate TTD_CERT_PASSPHRASE..."
    local v="" percobaan=0
    while [ -z "$v" ] && [ "$percobaan" -lt 3 ]; do
      percobaan=$((percobaan + 1))
      v="$(gen_hex32 | cut -c1-24)"
      if [ -z "$v" ] && [ "$percobaan" -lt 3 ]; then warn "Percobaan $percobaan gagal, coba lagi..."; sleep 2; fi
    done
    if [ -n "$v" ]; then
      env_set TTD_CERT_PASSPHRASE "$v"
      ringkasan+=("TTD_CERT_PASSPHRASE: dibuat")
    else
      gagal "Gagal generate TTD_CERT_PASSPHRASE setelah 3 percobaan (cek koneksi Docker Hub)."
    fi
  fi

  if env_kosong PASETO_SERVICE_SECRET_KEY || env_kosong PASETO_SERVICE_PUBLIC_KEY; then
    info "Generate keypair PASETO_SERVICE_SECRET_KEY/PUBLIC_KEY (unduh paket 'paseto' dari npm registry)..."
    local secret="" pub="" percobaan=0 out=""
    while { [ -z "$secret" ] || [ -z "$pub" ]; } && [ "$percobaan" -lt 3 ]; do
      percobaan=$((percobaan + 1))
      if cek_konektivitas_npm; then
        out="$(gen_paseto_keypair 2>&1)"
        secret="$(printf '%s\n' "$out" | awk -F= '/^SECRET=/{print substr($0,8)}')"
        pub="$(printf '%s\n' "$out" | awk -F= '/^PUBLIC=/{print substr($0,8)}')"
      fi
      if { [ -z "$secret" ] || [ -z "$pub" ]; } && [ "$percobaan" -lt 3 ]; then warn "Percobaan $percobaan gagal, coba lagi..."; sleep 2; fi
    done
    if [ -n "$secret" ] && [ -n "$pub" ]; then
      env_set PASETO_SERVICE_SECRET_KEY "$secret"
      env_set PASETO_SERVICE_PUBLIC_KEY "$pub"
      ringkasan+=("PASETO_SERVICE_SECRET_KEY/PUBLIC_KEY: dibuat")
    else
      gagal "Gagal generate keypair PASETO service setelah 3 percobaan (cek koneksi npm registry)."
      if [ -n "$out" ]; then
        warn "Output/error dari percobaan terakhir (docker run npm install paseto):"
        printf '%s\n' "$out" | sed 's/^/    /'
      fi
    fi
  fi

  # Kredensial infra OPSIONAL — docker-compose punya fallback default kalau
  # kosong (beda dgn 4 variabel wajib di atas), jadi aman kalau mau di-skip.
  local perlu_ganti=()
  for pasangan in "POSTGRES_PASSWORD:jpt_dev_password" "MINIO_ROOT_PASSWORD:minio_dev_password"; do
    local key="${pasangan%%:*}" default_dev="${pasangan#*:}"
    local cur; cur="$(env_get "$key")"
    if [ -z "$cur" ] || { [ -n "$default_dev" ] && [ "$cur" = "$default_dev" ]; }; then
      perlu_ganti+=("$key")
    fi
  done
  if [ "${#perlu_ganti[@]}" -gt 0 ]; then
    warn "Kredensial berikut masih kosong/pakai nilai contoh (tidak aman utk produksi): ${perlu_ganti[*]}"
    read -r -p "Generate nilai acak yang kuat utk semua itu sekarang? [Y/n]: " jawab
    if [ -z "$jawab" ] || [ "$jawab" = "y" ] || [ "$jawab" = "Y" ]; then
      for key in "${perlu_ganti[@]}"; do
        local v; v="$(gen_hex32 | cut -c1-24)"
        if [ -n "$v" ]; then env_set "$key" "$v"; ringkasan+=("$key: digenerate ulang"); fi
      done
    else
      info "Dilewati — ingat ganti manual sebelum produksi."
    fi
  fi

  echo
  info "Isi data akun Super Admin (satu-satunya cara membuatnya — tidak ada di form UI)."
  local email_lama; email_lama="$(env_get SUPER_ADMIN_EMAIL)"
  read -r -p "Email super admin [${email_lama:-kosongkan utk lewati bootstrap}]: " email_baru
  if [ -n "$email_baru" ]; then
    env_set SUPER_ADMIN_EMAIL "$email_baru"
    local pass_lama; pass_lama="$(env_get SUPER_ADMIN_PASSWORD)"
    if [ -z "$pass_lama" ]; then
      local pass_gen; pass_gen="$(gen_hex32 | cut -c1-20)"
      read -r -p "Password super admin [Enter utk pakai hasil generate acak]: " pass_baru
      if [ -z "$pass_baru" ]; then
        env_set SUPER_ADMIN_PASSWORD "$pass_gen"
        ringkasan+=("SUPER_ADMIN_PASSWORD (digenerate): ${pass_gen}")
      else
        env_set SUPER_ADMIN_PASSWORD "$pass_baru"
      fi
    fi
    local nama_baru
    read -r -p "Nama super admin [Super Admin]: " nama_baru
    [ -n "$nama_baru" ] && env_set SUPER_ADMIN_NAMA "$nama_baru"
  fi

  echo
  info "Konfigurasi port host (Enter = pakai nilai sekarang). Ganti kalau bentrok dgn service lain di server ini."
  for pasangan_port in "HTTP_PORT:80" "HTTPS_PORT:443" "APP_PORT:3100" "POSTGRES_PORT:5432" "REDIS_PORT:6379" "MINIO_API_PORT:9000" "MINIO_CONSOLE_PORT:9001"; do
    local pkey pdefault pcur pbaru
    pkey="${pasangan_port%%:*}"
    pdefault="${pasangan_port#*:}"
    pcur="$(env_get "$pkey")"; pcur="${pcur:-$pdefault}"
    read -r -p "  $pkey [$pcur]: " pbaru
    if [ -n "$pbaru" ]; then
      if [[ "$pbaru" =~ ^[0-9]+$ ]] && [ "$pbaru" -ge 1 ] && [ "$pbaru" -le 65535 ]; then
        env_set "$pkey" "$pbaru"
      else
        warn "  Port harus angka 1-65535 — dilewati, tetap pakai $pcur."
        env_set "$pkey" "$pcur"
      fi
    else
      env_set "$pkey" "$pcur"
    fi
  done

  echo
  local url_lama; url_lama="$(env_get APP_URL)"
  read -r -p "APP_URL (domain publik, mis. https://seleksi.instansi.go.id) [${url_lama:-http://localhost}]: " url_baru
  [ -n "$url_baru" ] && env_set APP_URL "$url_baru"

  mkdir -p "$ROOT_DIR/certs" "$BACKUP_DIR"
  chmod 700 "$ROOT_DIR/certs" "$BACKUP_DIR" 2>/dev/null # kunci privat TTD & isi backup — jangan world-readable

  if [ ! -f "$ROOT_DIR/certs/ttd-dev.p12" ]; then
    info "Sertifikat TTD (certs/ttd-dev.p12) belum ada — akan dibuat setelah image tooling di-build (menu 2)."
  else
    info "Sertifikat TTD sudah ada, dilewati."
  fi

  echo
  judul "Ringkasan Setup"
  if [ "${#ringkasan[@]}" -eq 0 ]; then
    info "Tidak ada nilai baru yang digenerate (semua sudah terisi)."
  else
    for baris in "${ringkasan[@]}"; do echo "  - $baris"; done
    warn "CATAT nilai di atas sekarang — tidak ditampilkan ulang otomatis."
  fi

  echo
  if validasi_env_wajib; then
    ok "Setup awal selesai. Lanjutkan ke menu 2 (Build & Jalankan)."
  else
    gagal "Setup awal BELUM lengkap — perbaiki koneksi lalu jalankan menu 1 lagi sebelum ke menu 2."
    return 1
  fi
}

# ===== Build & jalankan =====
generate_ssl_cert() {
  local paksa="${1:-}"
  mkdir -p "$ROOT_DIR/certs/nginx"
  if [ "$paksa" != "paksa" ] && [ -f "$ROOT_DIR/certs/nginx/fullchain.pem" ] && [ -f "$ROOT_DIR/certs/nginx/privkey.pem" ]; then
    info "Sertifikat TLS nginx sudah ada, dilewati (certs/nginx/)."
    return 0
  fi

  local url domain
  url="$(env_get APP_URL)"; url="${url:-http://localhost}"
  domain="${url#*://}"
  domain="${domain%%/*}"
  domain="${domain%%:*}"
  [ -z "$domain" ] && domain="localhost"

  info "Generate sertifikat TLS self-signed nginx utk domain: $domain ..."
  if run_timeout 60 docker run --rm -v "$ROOT_DIR/certs/nginx:/out" alpine sh -c \
    "apk add --no-cache openssl >/dev/null 2>&1 && openssl req -x509 -nodes -newkey rsa:2048 -days 3650 -keyout /out/privkey.pem -out /out/fullchain.pem -subj \"/CN=${domain}\" -addext \"subjectAltName=DNS:${domain},DNS:localhost,IP:127.0.0.1\""
  then
    ok "Sertifikat TLS dibuat: certs/nginx/fullchain.pem + privkey.pem"
    warn "Ini SELF-SIGNED — browser akan tandai 'tidak tepercaya'. GANTI dgn sertifikat resmi (certbot/Let's Encrypt atau CA instansi) sebelum produksi: cukup timpa kedua file di certs/nginx/, nginx tidak perlu diubah."
  else
    gagal "Gagal generate sertifikat TLS — nginx TIDAK AKAN BISA START sampai certs/nginx/fullchain.pem + privkey.pem ada."
    return 1
  fi
}

ssl_cert_menu() {
  judul "Sertifikat SSL Nginx"
  if [ -f "$ROOT_DIR/certs/nginx/fullchain.pem" ]; then
    info "Sertifikat saat ini: $(docker run --rm -v "$ROOT_DIR/certs/nginx:/c" alpine sh -c "apk add --no-cache openssl >/dev/null 2>&1 && openssl x509 -in /c/fullchain.pem -noout -subject -enddate" 2>/dev/null || echo "(gagal baca detail)")"
    warn "Generate ulang akan MENIMPA sertifikat yang ada."
    read -r -p "Lanjutkan generate self-signed baru? [y/N]: " jawab
    [ "$jawab" = "y" ] || [ "$jawab" = "Y" ] || { info "Dibatalkan."; return 0; }
  else
    info "Belum ada sertifikat — akan dibuat self-signed baru."
  fi
  generate_ssl_cert paksa || return 1
  info "Kalau nginx sedang jalan, restart supaya sertifikat baru dipakai (menu 7)."
  echo
  info "Utk pakai sertifikat RESMI (bukan self-signed): timpa langsung"
  info "certs/nginx/fullchain.pem dan certs/nginx/privkey.pem dgn milik Anda,"
  info "lalu restart nginx — tidak perlu jalankan menu ini."
}

build_dan_jalankan() {
  judul "Build & Jalankan"
  cek_prasyarat || return 1
  if [ ! -f "$ENV_FILE" ]; then
    gagal ".env belum ada — jalankan menu 1 (Setup Awal) dulu."
    return 1
  fi
  validasi_env_wajib || return 1

  info "Build image (app, notif-service, tooling)..."
  $DC --profile tooling build || { gagal "Build gagal."; return 1; }

  if [ ! -f "$ROOT_DIR/certs/ttd-dev.p12" ]; then
    info "Generate sertifikat TTD self-signed..."
    $DC --profile tooling run --rm tooling npm run buat-sertifikat-ttd || warn "Gagal generate sertifikat TTD — jalankan manual lewat menu 1/tooling nanti."
  fi

  generate_ssl_cert || return 1

  info "Menjalankan service inti (nginx, app, notif-service, postgres, redis, minio)..."
  $DC up -d || { gagal "Gagal menjalankan container."; return 1; }

  info "Menunggu PostgreSQL siap..."
  local n=0
  until $DC exec -T postgres pg_isready -U jpt >/dev/null 2>&1; do
    n=$((n+1))
    if [ "$n" -gt 30 ]; then gagal "PostgreSQL tidak siap setelah 60 detik."; return 1; fi
    sleep 2
  done
  ok "PostgreSQL siap."

  info "Membuat bucket MinIO (kalau belum ada)..."
  $DC --profile tooling run --rm tooling npm run init-bucket || $DC --profile tooling run --rm mc || warn "Gagal memastikan bucket MinIO — cek kredensial MINIO_ROOT_* di .env."

  info "Migrasi skema database..."
  $DC --profile tooling run --rm tooling npx prisma migrate deploy || { gagal "Migrasi gagal."; return 1; }

  info "Seed data master + bootstrap super admin..."
  $DC --profile tooling run --rm tooling npx prisma db seed || warn "Seed gagal/lewati — cek log di atas."

  ok "Selesai. Aplikasi seharusnya bisa diakses di APP_URL kamu (default http://localhost)."
  warn "Fitur worker (job queue) BELUM diaktifkan (worker.js belum diimplementasikan) — service 'worker' sengaja tidak ikut naik."
}

# Build & jalankan ulang khusus container App (+ notif-service & nginx)
# sehingga aplikasi Next.js berjalan penuh di dalam container Docker (tanpa perlu npm run di host).
build_dan_jalankan_app() {
  judul "Build & Jalankan Container App (v${APP_VERSION})"
  cek_prasyarat || return 1
  if [ ! -f "$ENV_FILE" ]; then
    gagal ".env belum ada — jalankan menu 1 (Setup Awal) dulu."
    return 1
  fi
  validasi_env_wajib || return 1

  generate_ssl_cert || return 1

  info "Memastikan container infrastruktur (postgres, redis, minio) berjalan..."
  $DC up -d postgres redis minio || { gagal "Gagal menjalankan infrastruktur."; return 1; }

  info "Build image container app & notif-service (Next.js Production v${APP_VERSION})..."
  $DC build app notif-service || { gagal "Build image app gagal."; return 1; }

  info "Menjalankan container app, notif-service, dan nginx..."
  $DC up -d app notif-service nginx || { gagal "Gagal menyalakan container app."; return 1; }

  $DC restart nginx >/dev/null 2>&1 || true

  local app_port; app_port="$(env_get APP_PORT)"; app_port="${app_port:-3100}"
  ok "Container app (v${APP_VERSION}) berhasil berjalan di Docker!"
  info "Akses langsung App : http://localhost:${app_port}"
  info "Akses via Nginx    : $(env_get APP_URL || echo http://localhost)"
  info "Kini Anda cukup Start / Stop container dari Docker Desktop atau './install.sh --start' / './install.sh --stop'."
}

start_semua() {
  judul "Start Semua Container"
  $DC start
  ok "Semua container telah dinyalakan."
}

sinkronkan_sequence() {
  info "Memeriksa & menyinkronkan sequence database PostgreSQL..."
  $DC exec -T postgres psql -U jpt -d jpt_seleksi -c "
  SELECT setval(pg_get_serial_sequence('audit_log', 'id'), COALESCE((SELECT MAX(id) FROM audit_log), 0) + 1, false);
  SELECT setval(pg_get_serial_sequence('kompetensi_level', 'id'), COALESCE((SELECT MAX(id) FROM kompetensi_level), 0) + 1, false);
  " >/dev/null 2>&1 || true
}

migrasi_db() {
  judul "Migrasi Database"
  $DC --profile tooling run --rm tooling npx prisma migrate deploy
  sinkronkan_sequence
}

seed_db() {
  judul "Seed Data Master + Super Admin"
  $DC --profile tooling run --rm tooling npx prisma db seed
  sinkronkan_sequence
}

status_container() {
  judul "Status Container"
  $DC ps
}

lihat_log() {
  judul "Lihat Log"
  echo "Service: nginx, app, notif-service, postgres, redis, minio, worker, tooling"
  read -r -p "Nama service (kosongkan = semua): " svc
  if [ -z "$svc" ]; then
    $DC logs -f --tail=200
  else
    $DC logs -f --tail=200 "$svc"
  fi
}

restart_semua() {
  judul "Restart"
  $DC restart
  sinkronkan_sequence
  ok "Semua container di-restart."
}

stop_semua() {
  judul "Stop"
  $DC stop
  ok "Semua container dihentikan (data & volume tetap ada). Jalankan lagi lewat menu 2."
}

# Backup LENGKAP dalam satu file .tar.gz: database (pg_dump), file MinIO
# (./data/minio — bind mount, lihat docker-compose.yml), sertifikat
# (./certs — TTD p12 + TLS nginx), dan .env (kunci PASETO, password DB, dst.
# — tanpa ini backup lain TIDAK BISA dipulihkan krn datanya terenkripsi/
# terautentikasi dgn kunci itu). Kalau salah satu bagian gagal, backup tetap
# lanjut utk bagian lain tapi ditandai di ringkasan akhir.
backup_semua() {
  judul "Backup Lengkap (Database + File MinIO + Sertifikat + .env)"
  mkdir -p "$BACKUP_DIR"
  chmod 700 "$BACKUP_DIR" 2>/dev/null # isinya .env/database dump — jangan world-readable
  local ts staging file gagal_bagian=()
  ts="$(date +%Y%m%d_%H%M%S)"
  staging="$BACKUP_DIR/.staging_$ts"
  file="$BACKUP_DIR/jpt_backup_${ts}.tar.gz"
  mkdir -p "$staging"
  chmod 700 "$staging" 2>/dev/null

  info "1/4 Database (pg_dump)..."
  if $DC exec -T postgres pg_dump -U jpt jpt_seleksi 2>/dev/null | gzip > "$staging/database.sql.gz" \
    && [ -s "$staging/database.sql.gz" ]; then
    ok "Database OK."
  else
    gagal "Backup database GAGAL — cek container postgres jalan (menu 5)."
    gagal_bagian+=("database")
    rm -f "$staging/database.sql.gz"
  fi

  info "2/4 File MinIO (./data/minio)..."
  if [ -d "$ROOT_DIR/data/minio" ]; then
    if tar -czf "$staging/minio-data.tar.gz" -C "$ROOT_DIR/data" minio 2>/dev/null; then
      ok "File MinIO OK."
    else
      gagal "Backup file MinIO gagal."
      gagal_bagian+=("minio")
    fi
  else
    warn "Folder data/minio belum ada (dilewati) — normal kalau aplikasi belum pernah dipakai upload file."
  fi

  info "3/4 Sertifikat (./certs)..."
  if [ -d "$ROOT_DIR/certs" ]; then
    if tar -czf "$staging/certs.tar.gz" -C "$ROOT_DIR" certs 2>/dev/null; then
      ok "Sertifikat OK."
    else
      gagal "Backup sertifikat gagal."
      gagal_bagian+=("certs")
    fi
  else
    warn "Folder certs belum ada — dilewati."
  fi

  info "4/4 .env (kunci & kredensial)..."
  if [ -f "$ENV_FILE" ]; then
    cp "$ENV_FILE" "$staging/env.backup"
    ok ".env OK."
  else
    gagal ".env tidak ditemukan — backup ini TIDAK LENGKAP, tidak bisa dipulihkan sepenuhnya nanti."
    gagal_bagian+=("env")
  fi

  {
    echo "Backup Seleksi JPT — dibuat $(date '+%Y-%m-%d %H:%M:%S %z')"
    echo "Isi: database.sql.gz, minio-data.tar.gz, certs.tar.gz, env.backup (yang berhasil saja)"
  } > "$staging/manifest.txt"

  tar -czf "$file" -C "$staging" . 2>/dev/null
  chmod 600 "$file" 2>/dev/null
  rm -rf "$staging"

  if [ ! -s "$file" ]; then
    gagal "Gagal membuat arsip backup akhir."
    return 1
  fi

  local ukuran; ukuran="$(du -h "$file" 2>/dev/null | cut -f1)"
  ok "Backup tersimpan: $file (${ukuran:-?})"
  if [ "${#gagal_bagian[@]}" -gt 0 ]; then
    warn "Bagian yang GAGAL dan tidak ikut ter-backup: ${gagal_bagian[*]} — backup ini TIDAK LENGKAP."
  fi
  warn "File ini berisi .env (KUNCI RAHASIA: PASETO, password DB) — simpan di tempat aman, JANGAN commit ke git,"
  warn "dan salin berkala ke LUAR server ini (mis. scp/rsync ke mesin lain) — kalau disknya rusak, backup yg"
  warn "hanya ada di server yang sama ikut hilang."
}

restore_semua() {
  local target="${1:-}"
  judul "Restore Lengkap (Database + File MinIO + Sertifikat + .env)"
  mkdir -p "$BACKUP_DIR"
  local file=""

  if [ -n "$target" ]; then
    if [ -f "$target" ]; then
      file="$target"
    elif [ -f "$BACKUP_DIR/$target" ]; then
      file="$BACKUP_DIR/$target"
    else
      gagal "File backup tidak ditemukan: $target"
      return 1
    fi
  else
    local daftar=("$BACKUP_DIR"/jpt_backup_*.tar.gz)
    if [ ! -e "${daftar[0]}" ]; then
      warn "Tidak ada file backup (jpt_backup_*.tar.gz) di $BACKUP_DIR"
      return 0
    fi
    info "File backup tersedia:"
    local i=1
    for f in "${daftar[@]}"; do echo "  $i) $(basename "$f")"; i=$((i+1)); done
    read -r -p "Pilih nomor file (0=batal): " pilihan
    [ "$pilihan" = "0" ] || [ -z "$pilihan" ] && return 0
    if ! [[ "$pilihan" =~ ^[0-9]+$ ]]; then gagal "Pilihan harus angka."; return 1; fi
    local idx=$((pilihan-1))
    file="${daftar[$idx]:-}"
    if [ -z "$file" ]; then gagal "Pilihan tidak valid."; return 1; fi
  fi

  warn "Ini akan MENIMPA database & file MinIO saat ini dengan isi: $(basename "$file")"
  warn "Sertifikat (certs/) akan ditimpa juga kalau ada di dalam backup. .env TIDAK otomatis ditimpa (lihat di bawah)."
  if [ "${RESTORE_CONFIRM:-}" != "HAPUS" ] && [ "${FORCE:-}" != "true" ]; then
    read -r -p "Ketik HAPUS untuk melanjutkan: " konfirmasi
    [ "$konfirmasi" = "HAPUS" ] || { info "Dibatalkan."; return 0; }
  fi

  local staging="$BACKUP_DIR/.restore_$$"
  mkdir -p "$staging"
  if ! tar -xzf "$file" -C "$staging" 2>/dev/null; then
    gagal "Gagal ekstrak file backup — file mungkin rusak."
    rm -rf "$staging"
    return 1
  fi

  if [ -f "$staging/database.sql.gz" ]; then
    info "Membersihkan database sebelum restore..."
    $DC exec -T postgres psql -U jpt -d jpt_seleksi -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO jpt; GRANT ALL ON SCHEMA public TO public;" >/dev/null 2>&1
    info "Restore database dari backup..."
    if gunzip -c "$staging/database.sql.gz" | $DC exec -T postgres psql -U jpt -d jpt_seleksi >/dev/null 2>&1; then
      ok "Database direstore."
    else
      gagal "Restore database gagal."
    fi
  else
    warn "Backup ini tidak berisi database.sql.gz — dilewati."
  fi

  if [ -f "$staging/minio-data.tar.gz" ]; then
    info "Restore file MinIO — hentikan container minio dulu supaya file tidak korup saat ditimpa..."
    $DC stop minio >/dev/null 2>&1
    rm -rf "$ROOT_DIR/data/minio"
    mkdir -p "$ROOT_DIR/data"
    tar -xzf "$staging/minio-data.tar.gz" -C "$ROOT_DIR/data"
    $DC up -d minio >/dev/null 2>&1
    ok "File MinIO direstore, container minio dinyalakan lagi."
  else
    warn "Backup ini tidak berisi minio-data.tar.gz — dilewati."
  fi

  if [ -f "$staging/certs.tar.gz" ]; then
    info "Restore sertifikat (certs/)..."
    tar -xzf "$staging/certs.tar.gz" -C "$ROOT_DIR"
    ok "Sertifikat direstore — restart nginx/app supaya sertifikat baru dipakai."
  fi

  if [ -f "$staging/env.backup" ]; then
    local salinan="$BACKUP_DIR/env.dari_backup_$(date +%Y%m%d_%H%M%S)"
    cp "$staging/env.backup" "$salinan"
    chmod 600 "$salinan" 2>/dev/null
    warn ".env DARI BACKUP TIDAK otomatis menimpa .env yang aktif sekarang (supaya tidak diam-diam mengganti"
    warn "kredensial produksi yang sedang dipakai). Kalau memang perlu (mis. pemulihan total di server baru),"
    warn "bandingkan/salin manual: diff .env \"$salinan\"   lalu cp \"$salinan\" .env kalau memang cocok."
  fi

  rm -rf "$staging"

  info "Memperbarui koneksi app (restart container app)..."
  $DC restart app >/dev/null 2>&1
  ok "Restore selesai dan aplikasi siap digunakan."
}

cek_kesehatan() {
  judul "Cek Kesehatan"
  $DC ps
  echo
  local url; url="$(env_get APP_URL)"; url="${url:-http://localhost}"
  local http_port; http_port="$(env_get HTTP_PORT)"; http_port="${http_port:-80}"
  local url_cek="$url"
  case "$url" in
    http://localhost|http://localhost/|http://127.0.0.1|http://127.0.0.1/) url_cek="http://localhost:${http_port}" ;;
  esac
  info "Cek nginx -> app ($url_cek/login)..."
  if curl -sf -o /dev/null -m 10 "$url_cek/login"; then ok "OK: $url_cek/login merespons."; else warn "Gagal mengakses $url_cek/login"; fi

  info "Cek PostgreSQL..."
  $DC exec -T postgres pg_isready -U jpt >/dev/null 2>&1 && ok "PostgreSQL siap." || warn "PostgreSQL belum siap."

  info "Cek Redis..."
  $DC exec -T redis redis-cli ping 2>/dev/null | grep -qi pong && ok "Redis merespons." || warn "Redis tidak merespons."

  local minio_port; minio_port="$(env_get MINIO_API_PORT)"; minio_port="${minio_port:-9000}"
  info "Cek MinIO..."
  curl -sf -o /dev/null -m 10 "http://localhost:${minio_port}/minio/health/live" && ok "MinIO sehat." || warn "MinIO tidak merespons di :${minio_port}."
}

reset_total() {
  judul "Reset Total (DESTRUKTIF)"
  warn "Ini akan MENGHAPUS SEMUA container, volume (sesi WhatsApp), DAN isi ./data/ (database, file MinIO)."
  warn "Semua data akan hilang permanen. Backup dulu lewat menu 9 kalau belum yakin."
  read -r -p "Ketik HAPUS untuk melanjutkan: " konfirmasi
  if [ "$konfirmasi" != "HAPUS" ]; then
    info "Dibatalkan."
    return 0
  fi
  $DC --profile tooling --profile worker down -v
  # Postgres/Redis/MinIO sengaja BUKAN named volume (lihat docker-compose.yml)
  # — datanya adalah folder biasa di ./data/, jadi "down -v" saja TIDAK
  # menghapusnya. Hapus eksplisit di sini supaya perilakunya tetap sesuai
  # peringatan di atas.
  rm -rf "$ROOT_DIR/data/postgres" "$ROOT_DIR/data/redis" "$ROOT_DIR/data/minio"
  ok "Semua container, volume, dan ./data/ dihapus. Jalankan menu 2 utk mulai dari nol."
}

# ===== Menu utama =====
tampilkan_menu() {
  echo
  printf "${C_BOLD}==================================================${C_RESET}\n"
  printf "${C_BOLD}  Installer Seleksi JPT v%s — Assessment Center${C_RESET}\n" "$APP_VERSION"
  printf "${C_BOLD}==================================================${C_RESET}\n"
  echo " 1) Setup awal (.env, kunci, akun super admin)"
  echo " 2) Build & jalankan semua (deploy penuh dari awal)"
  echo " 3) Build & jalankan container App saja (Next.js di Docker)"
  echo " 4) Migrasi database"
  echo " 5) Seed data master + super admin"
  echo " 6) Status container"
  echo " 7) Lihat log"
  echo " 8) Start semua service"
  echo " 9) Stop semua service"
  echo "10) Restart semua service"
  echo "11) Backup lengkap (database + file MinIO + sertifikat + .env)"
  echo "12) Restore dari backup lengkap"
  echo "13) Cek kesehatan"
  echo "14) Reset total — HAPUS SEMUA DATA (destruktif)"
  echo "15) Generate ulang sertifikat SSL nginx"
  echo " 0) Keluar"
  echo
}

main() {
  if [ "${1:-}" != "" ]; then
    case "$1" in
      --setup)   setup_awal ;;
      --deploy)  build_dan_jalankan ;;
      --app)     build_dan_jalankan_app ;;
      --migrate) migrasi_db ;;
      --seed)    seed_db ;;
      --start)   start_semua ;;
      --stop)    stop_semua ;;
      --restart) restart_semua ;;
      --status)  cek_kesehatan ;;
      --backup)  backup_semua ;;
      --restore) restore_semua "${2:-}" ;;
      *)
        echo "Penggunaan: $0 [--setup|--deploy|--app|--migrate|--seed|--start|--stop|--restart|--status|--backup|--restore]"
        exit 1
        ;;
    esac
    exit $?
  fi

  while true; do
    tampilkan_menu
    read -r -p "Pilih menu: " pilihan
    case "$pilihan" in
      1) setup_awal ;;
      2) build_dan_jalankan ;;
      3) build_dan_jalankan_app ;;
      4) migrasi_db ;;
      5) seed_db ;;
      6) status_container ;;
      7) lihat_log ;;
      8) start_semua ;;
      9) stop_semua ;;
      10) restart_semua ;;
      11) backup_semua ;;
      12) restore_semua ;;
      13) cek_kesehatan ;;
      14) reset_total ;;
      15) ssl_cert_menu ;;
      0) echo "Sampai jumpa."; exit 0 ;;
      *) warn "Pilihan tidak valid." ;;
    esac
    tekan_enter
  done
}

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  main "$@"
fi
