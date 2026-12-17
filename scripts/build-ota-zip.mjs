import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const releaseDir = path.join(rootDir, 'release');
const pkgPath = path.join(rootDir, 'package.json');

if (!fs.existsSync(distDir)) {
  console.error('❌ Chưa tìm thấy thư mục dist/. Hãy chạy "npm run build" trước.');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const version = (process.env.OTA_VERSION || pkg.version || '1.0.0').trim();
const notes =
  (process.env.OTA_NOTES || 'Cập nhật giao diện, công thức và tính năng mới.').trim();

function addDirToZip(zip, folderPath, relativePrefix = '') {
  const entries = fs.readdirSync(folderPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(folderPath, entry.name);
    const zipPath = relativePrefix ? `${relativePrefix}/${entry.name}` : entry.name;
    // Skip temporary AI Studio preview attachments so OTA bundle stays ultra-light
    if (zipPath === 'assets/aistudio' || zipPath.startsWith('assets/aistudio/')) {
      continue;
    }
    if (entry.isDirectory()) {
      addDirToZip(zip, fullPath, zipPath);
    } else if (entry.isFile()) {
      zip.file(zipPath, fs.readFileSync(fullPath));
    }
  }
}

async function main() {
  fs.mkdirSync(releaseDir, { recursive: true });
  const zip = new JSZip();
  addDirToZip(zip, distDir);

  const zipName = `bundle-v${version}.zip`;
  const zipOutPath = path.join(releaseDir, zipName);
  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  fs.writeFileSync(zipOutPath, buffer);
  const checksum = crypto.createHash('sha256').update(buffer).digest('hex');

  const manifest = {
    version,
    bundleUrl:
      process.env.OTA_BUNDLE_URL ||
      `https://github.com/<USERNAME>/<REPO>/releases/download/v${version}/${zipName}`,
    checksum,
    notes,
    updatedAt: new Date().toISOString(),
  };

  const manifestPath = path.join(releaseDir, 'update.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  const sizeKb = (buffer.length / 1024).toFixed(1);
  console.log(`✅ Đã tạo gói OTA: release/${zipName} (${sizeKb} KB)`);
  console.log(`🔑 Mã SHA-256 (dán vào OTA_CHECKSUM): ${checksum}`);
  console.log(`✅ Đã tạo file mẫu: release/update.json`);
  console.log('👉 Tải file .zip lên GitHub Releases, rồi dán link vào OTA_BUNDLE_URL và mã SHA-256 vào OTA_CHECKSUM!');
}

main().catch(err => {
  console.error('❌ Lỗi đóng gói OTA zip:', err);
  process.exit(1);
});
