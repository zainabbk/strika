const fs = require('fs');
const path = require('path');

const sharp = require('sharp');

const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';
const GREEN = '#00C853';

const SIZE = 1024;
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'images');

function pentagonPoints(cx, cy, radius, rotationDeg = -90) {
  const points = [];

  for (let index = 0; index < 5; index += 1) {
    const angle = ((rotationDeg + index * 72) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return points.join(' ');
}

function buildBallSvg(cx, cy, ballRadius) {
  const centerPentagonRadius = ballRadius * 0.2;
  const outerPentagonRadius = ballRadius * 0.1;
  const outerDistance = ballRadius * 0.62;
  const outerAngles = [-90, -18, 54, 126, 198];

  const outerPentagons = outerAngles
    .map((angle) => {
      const radians = (angle * Math.PI) / 180;
      const px = cx + outerDistance * Math.cos(radians);
      const py = cy + outerDistance * Math.sin(radians);

      return `<polygon points="${pentagonPoints(px, py, outerPentagonRadius, angle)}" fill="${GREEN}" />`;
    })
    .join('\n    ');

  return `
    <circle cx="${cx}" cy="${cy}" r="${ballRadius}" fill="${WHITE}" />
    <polygon points="${pentagonPoints(cx, cy, centerPentagonRadius)}" fill="${GREEN}" />
    ${outerPentagons}
    <circle cx="${cx}" cy="${cy}" r="${ballRadius}" fill="none" stroke="${GREEN}" stroke-width="${Math.max(4, ballRadius * 0.015)}" />
  `;
}

function buildSvg({ width, height, ballCx, ballCy, ballRadius, showText }) {
  const textSvg = showText
    ? `<text x="${width / 2}" y="${ballCy + ballRadius + 110}" text-anchor="middle" fill="${WHITE}" font-family="Arial, Helvetica, sans-serif" font-size="108" font-weight="700" letter-spacing="12">WCG</text>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="${BLACK}" />
  ${buildBallSvg(ballCx, ballCy, ballRadius)}
  ${textSvg}
</svg>`;
}

async function writePng(svg, outputPath) {
  await sharp(Buffer.from(svg)).png().toFile(outputPath);
}

async function generateIcons() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const iconSvg = buildSvg({
    width: SIZE,
    height: SIZE,
    ballCx: SIZE / 2,
    ballCy: 390,
    ballRadius: 260,
    showText: true,
  });

  const splashSvg = buildSvg({
    width: SIZE,
    height: SIZE,
    ballCx: SIZE / 2,
    ballCy: SIZE / 2,
    ballRadius: 200,
    showText: false,
  });

  const iconPath = path.join(OUTPUT_DIR, 'icon.png');
  const splashPath = path.join(OUTPUT_DIR, 'splash-icon.png');
  const faviconPath = path.join(OUTPUT_DIR, 'favicon.png');

  await writePng(iconSvg, iconPath);
  await writePng(splashSvg, splashPath);
  await sharp(iconPath).resize(48, 48).png().toFile(faviconPath);

  console.log(`Generated ${iconPath}`);
  console.log(`Generated ${splashPath}`);
  console.log(`Generated ${faviconPath}`);
}

generateIcons().catch((error) => {
  console.error('Failed to generate icons:', error);
  process.exit(1);
});
