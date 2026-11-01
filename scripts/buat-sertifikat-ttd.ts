// Generate sertifikat self-signed utk tanda tangan digital dokumen (dev/demo).
// GANTI dengan sertifikat resmi (mis. dari BSrE) sebelum dipakai di produksi —
// self-signed hanya membuktikan dokumen tidak diubah sejak ditandatangani,
// bukan identitas penandatangan yang diakui pihak ketiga.
// Pakai: npm run buat-sertifikat-ttd
import "dotenv/config";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import forge from "node-forge";

const DIR = "certs";
const PASSPHRASE = process.env.TTD_CERT_PASSPHRASE ?? "ganti-passphrase-ini";

function buatSertifikat() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 5);

  const attrs = [
    { name: "commonName", value: "Seleksi JPT (Dev Self-Signed)" },
    { name: "organizationName", value: "Instansi Penyelenggara Seleksi JPT" },
    { shortName: "OU", value: "Assessment Center" },
  ];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());

  const p12Asn1 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, cert, PASSPHRASE, { algorithm: "3des" });
  const p12Der = forge.asn1.toDer(p12Asn1).getBytes();

  if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
  writeFileSync(`${DIR}/ttd-dev.p12`, Buffer.from(p12Der, "binary"));
  console.log(`Sertifikat dibuat: ${DIR}/ttd-dev.p12`);
  console.log(`Passphrase: ${PASSPHRASE} (simpan sbg TTD_CERT_PASSPHRASE di .env bila belum sama)`);
}

buatSertifikat();
