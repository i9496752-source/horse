import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const workspaceRoot = process.cwd();
const rawRoot = path.join(workspaceRoot, "assets", "generated", "horse-parts", "raw");
const masterRoot = path.join(workspaceRoot, "assets", "generated", "horse-parts", "master");
const runtimeRoot = path.join(workspaceRoot, "assets", "generated", "horse-parts", "runtime");
const indexPath = path.join(workspaceRoot, "assets", "generated", "horse-parts", "prepared-index.json");
const layouts = JSON.parse(
  await readFile(path.join(workspaceRoot, "assets", "pixel-parts", "slot-layouts.json"), "utf8"),
);

const options = parseArgs(process.argv.slice(2));
const pngFiles = await collectPngFiles(rawRoot);
const selectedFiles = pngFiles
  .filter((file) => !options.slot || file.slot === options.slot)
  .filter((file) => !options.style || file.style === options.style)
  .filter((file) => !options.id || file.id === options.id)
  .slice(0, options.limit ?? pngFiles.length);

if (selectedFiles.length === 0) {
  console.log("没有找到可处理的原始部件 PNG。");
  process.exit(0);
}

const preparedIndex = {
  generatedAt: new Date().toISOString(),
  masterSize: layouts.masterSize,
  runtimeSize: layouts.runtimeSize,
  paletteColors: layouts.paletteColors,
  entries: [],
};

console.log(
  [
    `条目数: ${selectedFiles.length}`,
    `master: ${layouts.masterSize}`,
    `runtime: ${layouts.runtimeSize}`,
  ].join(" | "),
);

for (let index = 0; index < selectedFiles.length; index += 1) {
  const file = selectedFiles[index];
  const layout = layouts.slots[file.slot];

  if (!layout) {
    console.log(`[${index + 1}/${selectedFiles.length}] ${file.id} 缺少布局预设，跳过。`);
    continue;
  }

  const rawBuffer = await readFile(file.path);
  const trimmedBuffer = await trimTransparentEdges(rawBuffer);
  const fitted = await fitIntoCanvas(trimmedBuffer, layout, layouts.masterSize, layouts.paletteColors);
  const runtimeBuffer = await sharp(fitted.buffer)
    .resize(layouts.runtimeSize, layouts.runtimeSize, {
      kernel: sharp.kernel.nearest,
      fit: "fill",
    })
    .png({ palette: true, colors: layouts.paletteColors })
    .toBuffer();

  const masterDir = path.join(masterRoot, file.slot, file.style);
  const runtimeDir = path.join(runtimeRoot, file.slot, file.style);
  const masterPath = path.join(masterDir, `${file.id}.png`);
  const runtimePath = path.join(runtimeDir, `${file.id}.png`);
  const metaPath = path.join(masterDir, `${file.id}.json`);

  await mkdir(masterDir, { recursive: true });
  await mkdir(runtimeDir, { recursive: true });

  await writeFile(masterPath, fitted.buffer);
  await writeFile(runtimePath, runtimeBuffer);

  const meta = {
    id: file.id,
    slot: file.slot,
    style: file.style,
    sourcePath: path.relative(workspaceRoot, file.path),
    sourceMetaPath: file.metaPath ? path.relative(workspaceRoot, file.metaPath) : null,
    output: {
      master: path.relative(workspaceRoot, masterPath),
      runtime: path.relative(workspaceRoot, runtimePath),
    },
    placement: fitted.placement,
    sourceBounds: fitted.sourceBounds,
    generatedAt: new Date().toISOString(),
  };

  await writeFile(metaPath, JSON.stringify(meta, null, 2));
  preparedIndex.entries.push(meta);

  console.log(
    `[${index + 1}/${selectedFiles.length}] ${file.id} -> ${path.relative(workspaceRoot, runtimePath)}`,
  );
}

await mkdir(path.dirname(indexPath), { recursive: true });
await writeFile(indexPath, JSON.stringify(preparedIndex, null, 2));

async function collectPngFiles(rootPath) {
  if (!(await exists(rootPath))) {
    return [];
  }

  const found = [];
  await walk(rootPath, async (filePath) => {
    if (!filePath.toLowerCase().endsWith(".png")) {
      return;
    }

    const relative = path.relative(rootPath, filePath).split(path.sep);
    if (relative.length < 3) {
      return;
    }

    const [slot, style, filename] = relative;
    const id = filename.replace(/\.png$/i, "");
    const metaPath = path.join(path.dirname(filePath), `${id}.json`);

    found.push({
      id,
      slot,
      style,
      path: filePath,
      metaPath: (await exists(metaPath)) ? metaPath : null,
    });
  });

  return found.sort((left, right) => left.id.localeCompare(right.id));
}

async function walk(currentPath, onFile) {
  const entries = await readdir(currentPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(currentPath, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath, onFile);
      continue;
    }

    await onFile(fullPath);
  }
}

async function trimTransparentEdges(buffer) {
  try {
    return await sharp(buffer).ensureAlpha().trim().png().toBuffer();
  } catch {
    return sharp(buffer).ensureAlpha().png().toBuffer();
  }
}

async function fitIntoCanvas(buffer, layout, canvasSize, paletteColors) {
  const trimmedMeta = await sharp(buffer).metadata();
  const resizedBuffer = await sharp(buffer)
    .resize({
      width: layout.fitBox.width,
      height: layout.fitBox.height,
      fit: "inside",
      kernel: sharp.kernel.nearest,
      withoutEnlargement: false,
    })
    .png()
    .toBuffer();
  const resizedMeta = await sharp(resizedBuffer).metadata();

  const width = resizedMeta.width ?? layout.fitBox.width;
  const height = resizedMeta.height ?? layout.fitBox.height;
  const placement = computePlacement(layout.mode, layout.anchor, width, height);

  const canvas = await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: resizedBuffer,
        left: placement.left,
        top: placement.top,
      },
    ])
    .png({ palette: true, colors: paletteColors })
    .toBuffer();

  return {
    buffer: canvas,
    sourceBounds: {
      width: trimmedMeta.width ?? 0,
      height: trimmedMeta.height ?? 0,
      fittedWidth: width,
      fittedHeight: height,
    },
    placement,
  };
}

function computePlacement(mode, anchor, width, height) {
  if (mode === "center") {
    return {
      mode,
      anchorX: anchor.x,
      anchorY: anchor.y,
      left: Math.round(anchor.x - width / 2),
      top: Math.round(anchor.y - height / 2),
    };
  }

  if (mode === "bottom-center") {
    return {
      mode,
      anchorX: anchor.x,
      anchorY: anchor.y,
      left: Math.round(anchor.x - width / 2),
      top: Math.round(anchor.y - height),
    };
  }

  if (mode === "top-center") {
    return {
      mode,
      anchorX: anchor.x,
      anchorY: anchor.y,
      left: Math.round(anchor.x - width / 2),
      top: Math.round(anchor.y),
    };
  }

  if (mode === "right-center") {
    return {
      mode,
      anchorX: anchor.x,
      anchorY: anchor.y,
      left: Math.round(anchor.x - width),
      top: Math.round(anchor.y - height / 2),
    };
  }

  return {
    mode,
    anchorX: anchor.x,
    anchorY: anchor.y,
    left: 0,
    top: 0,
  };
}

function parseArgs(args) {
  const parsed = {
    slot: undefined,
    style: undefined,
    id: undefined,
    limit: undefined,
  };

  for (const arg of args) {
    if (arg.startsWith("--slot=")) {
      parsed.slot = arg.slice("--slot=".length);
      continue;
    }

    if (arg.startsWith("--style=")) {
      parsed.style = arg.slice("--style=".length);
      continue;
    }

    if (arg.startsWith("--id=")) {
      parsed.id = arg.slice("--id=".length);
      continue;
    }

    if (arg.startsWith("--limit=")) {
      parsed.limit = Number(arg.slice("--limit=".length));
    }
  }

  return parsed;
}

async function exists(targetPath) {
  try {
    await stat(targetPath);
    return true;
  } catch {
    return false;
  }
}
