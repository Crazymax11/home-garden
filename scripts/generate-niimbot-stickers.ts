/**
 * Стикеры для Niimbot B1 — этикетки 58×40 мм.
 * Печать: NIIMBOT app → импорт картинки / печать с телефона или ПК.
 *
 * Запуск: npx tsx scripts/generate-niimbot-stickers.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import initialPlantsData from '../src/data/initialPlants.json';
import plantCatalogData from '../src/data/plantCatalog.json';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/** 8 точек/мм — стандарт Niimbot 203 dpi */
const DOTS_PER_MM = 8;
const LABEL_W_MM = 58;
const LABEL_H_MM = 40;
const WIDTH = LABEL_W_MM * DOTS_PER_MM; // 464
const HEIGHT = LABEL_H_MM * DOTS_PER_MM; // 320

const OUT_DIR = path.join(ROOT, 'stickers', 'niimbot-58x40');
const PLANTS_DIR = path.join(ROOT, 'public', 'plants');

const IMAGE_ALIAS: Record<string, string> = {
  'schefflera-large': 'schefflera',
  'yucca-enkel': 'yucca'
};

const LIGHT_SHORT: Record<string, string> = {
  bright: 'яркий / у окна',
  medium: 'средний свет',
  dim: 'полутень',
  dark: 'мало света'
};

const LIGHT_EMOJI: Record<string, string> = {
  bright: '☀️',
  medium: '🌤',
  dim: '☁️',
  dark: '🌑'
};

const SOIL_SHORT: Record<string, string> = {
  keep_moist: 'не давать просыхать',
  top_dry: 'после подсыхания верха',
  mostly_dry: 'когда почти сухая',
  bone_dry: 'только когда сухая'
};

interface CatalogFlower {
  id: string;
  nameRu: string;
  defaultWateringFrequencyDays: number;
  defaultWateringVolume: string;
  defaultSoilDrynessTarget?: string;
  warningNotesRu?: string;
  defaultImageUrl?: string;
}

interface SeedPlant {
  id: string;
  name: string;
  place: string;
  catalogFlowerId?: string;
  careConditions: { lightLevel: string };
}

const catalog = plantCatalogData as CatalogFlower[];
const seeds = initialPlantsData as SeedPlant[];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveImageFile(catalogFlowerId: string): string {
  const base = IMAGE_ALIAS[catalogFlowerId] ?? catalogFlowerId;
  return path.join(PLANTS_DIR, `${base}.png`);
}

function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max - 1)}…`;
}

/** На стикере без №1/№2 — дубликаты отличаются местом на полке. */
function stickerLabelName(name: string): string {
  return name.replace(/\s*№\s*\d+\s*$/u, '').trim();
}

function stickerWarning(note?: string): string | undefined {
  if (!note) {
    return undefined;
  }
  if (/недолить|перелить/i.test(note)) {
    return 'Лучше недолить, чем перелить';
  }
  return truncate(note, 36);
}

function wrapName(name: string, maxChars: number, maxLines: number): string[] {
  if (name.length <= maxChars) {
    return [name];
  }
  const words = name.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) {
        lines.push(current);
      }
      current = word;
      if (lines.length >= maxLines - 1) {
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(truncate(current, maxChars));
  }
  return lines.slice(0, maxLines);
}

/** Верх: название справа от картинки. Низ: уход с эмодзи. */
function buildOverlaySvg(input: {
  name: string;
  lightEmoji: string;
  light: string;
  watering: string;
  soil: string;
  note?: string;
}): Buffer {
  const nameLines = wrapName(input.name, 15, 2);
  const nameBlock =
    nameLines.length === 1
      ? `<text x="118" y="68" font-size="24" font-weight="800">${escapeXml(nameLines[0])}</text>`
      : nameLines
          .map(
            (line, index) =>
              `<text x="118" y="${44 + index * 28}" font-size="20" font-weight="800">${escapeXml(line)}</text>`
          )
          .join('');

  const careLines = [
    `${input.lightEmoji}  ${input.light}`,
    `💧  ${input.watering}`,
    `🌱  ${input.soil}`
  ];
  if (input.note) {
    careLines.push(`⚠️  ${input.note}`);
  }

  const areaTop = 138;
  const areaBottom = HEIGHT - 18;
  const step = (areaBottom - areaTop) / careLines.length;
  const careCenterX = Math.round(WIDTH / 2) + 28;

  const careSvg = careLines
    .map((line, index) => {
      const y = Math.round(areaTop + step * (index + 0.72));
      const isNote = Boolean(input.note) && index === careLines.length - 1;
      const size = isNote ? 14 : 18;
      const weight = isNote ? 600 : 700;
      return `<text x="${careCenterX}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${weight}">${escapeXml(line)}</text>`;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="white"/>
  <line x1="24" y1="112" x2="${WIDTH - 24}" y2="112" stroke="#111" stroke-width="1.5"/>
  <g font-family="Segoe UI Emoji, Segoe UI, Arial, sans-serif" fill="#111">
    ${nameBlock}
    ${careSvg}
  </g>
</svg>`;

  return Buffer.from(svg);
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/№/g, 'n')
    .replace(/[^a-zа-яё0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

async function renderSticker(seed: SeedPlant): Promise<string> {
  const flower = catalog.find((item) => item.id === seed.catalogFlowerId);
  if (!flower || !seed.catalogFlowerId) {
    throw new Error(`Нет каталога для ${seed.name}`);
  }

  const imagePath = resolveImageFile(seed.catalogFlowerId);
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Нет картинки: ${imagePath}`);
  }

  const lightLevel = seed.careConditions.lightLevel;
  const light = LIGHT_SHORT[lightLevel] ?? lightLevel;
  const lightEmoji = LIGHT_EMOJI[lightLevel] ?? '☀️';
  const days = flower.defaultWateringFrequencyDays;
  const watering = `каждые ${days} дн., ${flower.defaultWateringVolume}`;
  const soilKey = flower.defaultSoilDrynessTarget ?? 'top_dry';
  const soil = SOIL_SHORT[soilKey] ?? soilKey;
  const note = stickerWarning(flower.warningNotesRu);
  const labelName = stickerLabelName(seed.name);

  const imageSize = 96;
  const plantImage = await sharp(imagePath)
    .resize(imageSize, imageSize, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 1 }
    })
    .greyscale()
    .normalize()
    .png()
    .toBuffer();

  const overlay = await sharp(
    buildOverlaySvg({
      name: labelName,
      lightEmoji,
      light,
      watering,
      soil,
      note
    })
  )
    .png()
    .toBuffer();

  const fileName = `${slugify(seed.name)}.png`;
  const outPath = path.join(OUT_DIR, fileName);

  await sharp({
    create: {
      width: WIDTH,
      height: HEIGHT,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
    .composite([
      { input: overlay, left: 0, top: 0 },
      { input: plantImage, left: 10, top: 10 }
    ])
    .png({ compressionLevel: 9, palette: true })
    .toFile(outPath);

  return fileName;
}

function writeIndexHtml(files: { name: string; file: string; place: string }[]): void {
  const cards = files
    .map(
      (item) => `
    <figure>
      <img src="${item.file}" alt="${escapeXml(item.name)}" width="${WIDTH}" height="${HEIGHT}" />
      <figcaption>${escapeXml(item.name)}<br/><span>${escapeXml(item.place)}</span></figcaption>
    </figure>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <title>Стикеры Niimbot 58×40</title>
  <style>
    body { font-family: Segoe UI, Arial, sans-serif; margin: 1.5rem; background: #f4f4f4; color: #111; }
    h1 { margin: 0 0 0.35rem; }
    p { color: #444; max-width: 40rem; }
    .grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); margin-top: 1.5rem; }
    figure { background: #fff; border: 1px solid #ddd; border-radius: 8px; margin: 0; padding: 0.75rem; }
    img { display: block; width: 100%; height: auto; border: 1px dashed #bbb; background: #fff; }
    figcaption { font-size: 0.9rem; margin-top: 0.5rem; }
    figcaption span { color: #666; font-size: 0.8rem; }
  </style>
</head>
<body>
  <h1>Стикеры для Niimbot B1 — 58×40 мм</h1>
  <p>
    PNG ${WIDTH}×${HEIGHT} px. В NIIMBOT: этикетка 58×40 → картинка на весь размер → печать.
  </p>
  <div class="grid">${cards}</div>
</body>
</html>`;

  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), html, 'utf8');
}

function writeReadme(): void {
  const text = `# Стикеры Niimbot B1 — 58×40 мм

Размер: **58×40 мм** · файлы **${WIDTH}×${HEIGHT} px**

Макет: сверху рисунок + название, ниже уход с эмодзи (свет / полив / земля).

## Печать

1. NIIMBOT → этикетка **58×40**
2. Вставить PNG на весь размер
3. Печать

\`\`\`bash
npm run stickers:niimbot
\`\`\`
`;
  fs.writeFileSync(path.join(OUT_DIR, 'README.md'), text, 'utf8');
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const generated: { name: string; file: string; place: string }[] = [];

  for (const seed of seeds) {
    const file = await renderSticker(seed);
    generated.push({ name: seed.name, file, place: seed.place });
    console.log(`✓ ${seed.name} → ${file}`);
  }

  writeIndexHtml(generated);
  writeReadme();
  console.log(`\nГотово: ${generated.length} стикеров в ${path.relative(ROOT, OUT_DIR)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
