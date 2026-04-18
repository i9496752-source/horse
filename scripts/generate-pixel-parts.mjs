import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const workspaceRoot = process.cwd();
const manifestPath = path.join(workspaceRoot, "assets", "pixel-parts", "parts-manifest.json");
const defaultEnvPath = path.join(workspaceRoot, ".env.local");

const options = parseArgs(process.argv.slice(2));
const env = await loadEnv(defaultEnvPath);
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

const apiKey = process.env.DASHSCOPE_API_KEY ?? env.DASHSCOPE_API_KEY ?? "";
const baseUrl =
  process.env.DASHSCOPE_BASE_URL ??
  env.DASHSCOPE_BASE_URL ??
  "https://dashscope.aliyuncs.com/api/v1";
const model =
  options.model ??
  process.env.DASHSCOPE_IMAGE_MODEL ??
  env.DASHSCOPE_IMAGE_MODEL ??
  manifest.defaults.model;
const size =
  options.size ??
  process.env.DASHSCOPE_IMAGE_SIZE ??
  env.DASHSCOPE_IMAGE_SIZE ??
  manifest.defaults.size;
const promptExtend =
  options.promptExtend ??
  parseBoolean(process.env.DASHSCOPE_PROMPT_EXTEND, parseBoolean(env.DASHSCOPE_PROMPT_EXTEND, manifest.defaults.promptExtend));
const watermark =
  options.watermark ??
  parseBoolean(process.env.DASHSCOPE_WATERMARK, parseBoolean(env.DASHSCOPE_WATERMARK, manifest.defaults.watermark));
const limit = options.limit;
const dryRun = options.dryRun;
const outputRoot = path.join(workspaceRoot, "assets", "generated", "horse-parts", "raw");

const filteredEntries = manifest.entries
  .filter((entry) => !options.slot || entry.slot === options.slot)
  .filter((entry) => !options.style || entry.style === options.style)
  .filter((entry) => !options.id || entry.id === options.id)
  .slice(0, limit ?? manifest.entries.length);

if (filteredEntries.length === 0) {
  console.log("没有匹配到任何部件条目。");
  process.exit(0);
}

if (!dryRun && !apiKey) {
  throw new Error("缺少 DASHSCOPE_API_KEY。请在 .env.local 或当前 shell 中设置它。");
}

console.log(
  [
    `条目数: ${filteredEntries.length}`,
    `模型: ${model}`,
    `尺寸: ${size}`,
    `模式: ${dryRun ? "dry-run" : "generate"}`,
  ].join(" | "),
);

for (let index = 0; index < filteredEntries.length; index += 1) {
  const entry = filteredEntries[index];
  const partDir = path.join(outputRoot, entry.slot, entry.style);
  const imagePath = path.join(partDir, `${entry.id}.png`);
  const metaPath = path.join(partDir, `${entry.id}.json`);
  const prompt = buildPrompt(manifest, entry);

  console.log(`[${index + 1}/${filteredEntries.length}] ${entry.id}`);

  if (dryRun) {
    console.log(prompt);
    console.log("");
    continue;
  }

  await mkdir(partDir, { recursive: true });

  if (options.resume && (await exists(imagePath))) {
    console.log("  已存在，跳过。");
    continue;
  }

  const payload = {
    model,
    input: {
      messages: [
        {
          role: "user",
          content: [{ text: prompt }],
        },
      ],
    },
    parameters: {
      size,
      prompt_extend: promptExtend,
      watermark,
      negative_prompt: manifest.globalNegativePrompt,
    },
  };

  const response = await fetch(`${baseUrl}/services/aigc/multimodal-generation/generation`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(`DashScope 请求失败 (${response.status}): ${stringifyError(result)}`);
  }

  const imageUrl = getImageUrl(result);
  if (!imageUrl) {
    throw new Error(`未从响应中解析到图片地址: ${JSON.stringify(result)}`);
  }

  const imageResponse = await fetch(imageUrl);
  if (!imageResponse.ok) {
    throw new Error(`下载图片失败 (${imageResponse.status})：${imageUrl}`);
  }

  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  await writeFile(imagePath, buffer);
  await writeFile(
    metaPath,
    JSON.stringify(
      {
        id: entry.id,
        slot: entry.slot,
        style: entry.style,
        model,
        size,
        prompt,
        negativePrompt: manifest.globalNegativePrompt,
        promptExtend,
        watermark,
        generatedAt: new Date().toISOString(),
        sourceImageUrl: imageUrl,
      },
      null,
      2,
    ),
  );

  console.log(`  已保存 -> ${path.relative(workspaceRoot, imagePath)}`);

  if (options.delayMs > 0 && index < filteredEntries.length - 1) {
    await sleep(options.delayMs);
  }
}

function buildPrompt(manifest, entry) {
  return [
    manifest.globalPromptPrefix,
    `槽位：${entry.slotLabel}。`,
    `风格：${entry.styleLabel}。`,
    `目标：${entry.summary}`,
    entry.prompt,
    "必须只生成单个马部件，不要生成完整的马，也不要额外加入其他部件。",
  ].join(" ");
}

function getImageUrl(result) {
  const content = result?.output?.choices?.[0]?.message?.content;
  if (!Array.isArray(content)) {
    return "";
  }

  const imageBlock = content.find((item) => typeof item?.image === "string");
  return imageBlock?.image ?? "";
}

function parseArgs(args) {
  const parsed = {
    dryRun: false,
    resume: true,
    limit: undefined,
    slot: undefined,
    style: undefined,
    id: undefined,
    model: undefined,
    size: undefined,
    delayMs: 1200,
    promptExtend: undefined,
    watermark: undefined,
  };

  for (const arg of args) {
    if (arg === "--dry-run") {
      parsed.dryRun = true;
      continue;
    }

    if (arg === "--no-resume") {
      parsed.resume = false;
      continue;
    }

    if (arg.startsWith("--limit=")) {
      parsed.limit = Number(arg.slice("--limit=".length));
      continue;
    }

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

    if (arg.startsWith("--model=")) {
      parsed.model = arg.slice("--model=".length);
      continue;
    }

    if (arg.startsWith("--size=")) {
      parsed.size = arg.slice("--size=".length);
      continue;
    }

    if (arg.startsWith("--delay-ms=")) {
      parsed.delayMs = Number(arg.slice("--delay-ms=".length));
      continue;
    }

    if (arg.startsWith("--prompt-extend=")) {
      parsed.promptExtend = parseBoolean(arg.slice("--prompt-extend=".length), false);
      continue;
    }

    if (arg.startsWith("--watermark=")) {
      parsed.watermark = parseBoolean(arg.slice("--watermark=".length), false);
    }
  }

  return parsed;
}

async function loadEnv(filePath) {
  if (!(await exists(filePath))) {
    return {};
  }

  const raw = await readFile(filePath, "utf8");
  const output = {};

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^"(.*)"$/, "$1");
    output[key] = value;
  }

  return output;
}

async function exists(targetPath) {
  try {
    await stat(targetPath);
    return true;
  } catch {
    return false;
  }
}

function parseBoolean(value, fallback) {
  if (typeof value !== "string") {
    return fallback;
  }

  if (["true", "1", "yes", "on"].includes(value.toLowerCase())) {
    return true;
  }

  if (["false", "0", "no", "off"].includes(value.toLowerCase())) {
    return false;
  }

  return fallback;
}

function stringifyError(value) {
  if (!value) {
    return "未知错误";
  }

  if (typeof value === "string") {
    return value;
  }

  if (value.message) {
    return value.message;
  }

  return JSON.stringify(value);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
