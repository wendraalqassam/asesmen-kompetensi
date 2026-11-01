# API Notif Service

Base URL internal: `http://notif-service:4000` — semua endpoint (kecuali /health) wajib header `Authorization: Bearer <PASETO v4.public service token>` (audience `notif-service`, issuer `jpt-app`).

| Method | Path | Body | Keterangan |
|---|---|---|---|
| GET | /health | - | liveness |
| POST | /send/email | `{to, subject, html}` | kirim email via SMTP |
| POST | /send/whatsapp | `{to, message}` | kirim WA via provider aktif |
| GET | /wa/status | - | status provider WA (utk wwebjs: info QR login) |

Provider WA dipilih via env/app_setting `WA_PROVIDER`: `official` (Cloud API) atau `wwebjs` (non-official; perlu `npm i whatsapp-web.js qrcode`).
