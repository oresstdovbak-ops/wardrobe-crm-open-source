const sharp = require("sharp");
const pngToIco = require("png-to-ico").default;
const fs = require("fs");
const path = require("path");

// Раніше (edge-to-edge, без чорного бордюра) навмисно прибирали власне заокруглення в
// installable PWA-іконках, бо теоретично iOS/Android накладають ДРУГУ свою маску поверх уже
// заокругленого краю. На практиці на реальному телефоні це виглядало гірше — просто суцільна
// помаранчева пляма без жодного контуру, "не рідна" поруч з іншими іконками на екрані. Тому
// повертаємо той самий чорний бордюр-"клавішу", що й у favicon.svg/Electron, для ВСІХ іконок —
// PWA-мутація відрізняється лише safeZoneScale (менша літера для maskable, щоб Android-маска
// не обрізала краї).
// maskable: true — для Android adaptive-іконки (icon-maskable-512): зовнішній квадрат МАЄ
// заливати полотно край-в-край без прозорих кутів (свій rx тут дав би прозорі кути поза
// заокругленням, а адаптивні іконки прозорості не терплять) — Android сам вирізає фінальну
// форму (коло/сквіркл/квадрат) із цього суцільного квадрата, тож "бордюр" тут — просто широкі
// чорні поля, а не власне заокруглення.
function keycapIconSvg(size, { safeZoneScale = 1, maskable = false } = {}) {
  const outerRx = maskable ? 0 : size * 0.24;
  const inset = size * 0.12 * (2 - safeZoneScale); // при меншому safeZoneScale лишаємо ширші поля
  const faceSize = size - inset * 2;
  const faceRx = faceSize * 0.237;
  const fontSize = faceSize * 0.98 * 0.62;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F7B96A"/>
      <stop offset="100%" stop-color="#E3821E"/>
    </linearGradient>
    <radialGradient id="gloss" cx="50%" cy="0%" r="75%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38"/>
      <stop offset="60%" stop-color="#FFFFFF" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="clip">
      <rect x="${inset}" y="${inset}" width="${faceSize}" height="${faceSize}" rx="${faceRx}"/>
    </clipPath>
  </defs>
  <rect width="${size}" height="${size}" rx="${outerRx}" fill="#0C0E0B"/>
  <rect x="${inset}" y="${inset}" width="${faceSize}" height="${faceSize}" rx="${faceRx}" fill="url(#face)"/>
  <text x="${size / 2}" y="${size / 2 + faceSize * 0.2}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="${fontSize}" fill="#0C0E0B">W</text>
  <rect x="${inset}" y="${inset}" width="${faceSize}" height="${faceSize}" fill="url(#gloss)" clip-path="url(#clip)"/>
</svg>`;
}

(async () => {
  const publicDir = path.join(__dirname, "public");
  const buildDir = path.join(__dirname, "build");

  // favicon.svg → Electron .ico/icon.png (браузерна вкладка + taskbar; ОС тут нічого не маскує,
  // тож лишаємо власний бордюр-"клавішу" з favicon.svg як є).
  const svgPath = path.join(publicDir, "favicon.svg");
  const svg = fs.readFileSync(svgPath);
  const sizes = [16, 32, 48, 256];
  const pngBuffers = await Promise.all(sizes.map((s) => sharp(svg).resize(s, s).png().toBuffer()));
  const icoBuffer = await pngToIco(pngBuffers);
  fs.writeFileSync(path.join(buildDir, "icon.ico"), icoBuffer);
  await sharp(svg).resize(256, 256).png().toFile(path.join(buildDir, "icon.png"));

  // Installable PWA-іконки — той самий бордюр-"клавіша", що й favicon/Electron (див. коментар
  // вище функції keycapIconSvg).
  await sharp(Buffer.from(keycapIconSvg(180))).png().toFile(path.join(publicDir, "apple-touch-icon.png"));
  await sharp(Buffer.from(keycapIconSvg(192))).png().toFile(path.join(publicDir, "icon-192.png"));
  await sharp(Buffer.from(keycapIconSvg(512))).png().toFile(path.join(publicDir, "icon-512.png"));
  // Maskable (Android adaptive) — ширші поля навколо "клавіші", щоб влізти в safe zone
  // (центральне коло ~66% діаметра) — інакше агресивний круглий/квадратний launcher-кроп на
  // деяких Android-оболонках обрізає краї бордюра.
  await sharp(Buffer.from(keycapIconSvg(512, { safeZoneScale: 0.72, maskable: true })))
    .png()
    .toFile(path.join(publicDir, "icon-maskable-512.png"));

  console.log("icon.ico + icon.png (build/) і apple-touch-icon/icon-192/icon-512/icon-maskable-512 (public/) оновлено");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
