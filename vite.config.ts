import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv, type Plugin } from "vite";

function oracleProxy(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), "");
  const apiKey = env.OPENROUTER_API_KEY;
  const model = env.OPENROUTER_MODEL || "openai/gpt-4o-mini";

  return {
    name: "openrouter-oracle-proxy",
    configureServer(server) {
      server.middlewares.use("/api/oracle", async (req, res, next) => {
        if (req.method !== "POST") {
          next();
          return;
        }

        try {
          const payload = await readJson(req);

          if (!apiKey) {
            respondJson(res, 200, {
              speech: "门那边没有回音，于是它先用自己的旧声音说话。",
            });
            return;
          }

          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "http://localhost:4173",
              "X-Title": "Shenma Local Prototype",
            },
            body: JSON.stringify({
              model,
              temperature: 0.95,
              max_tokens: 240,
              messages: [
                {
                  role: "system",
                  content:
                    "你是中文游戏《神马？？？》里的一层角色共演 AI。你负责替一匹被培育中的神异幼马说一句短而有角色感的话，并可补一条简短系统注解。输出必须是 JSON，格式为 {\"speech\":\"...\",\"note\":\"...\"}。speech 不超过 42 个汉字，note 不超过 36 个汉字。不要解释，不要 markdown。",
                },
                {
                  role: "user",
                  content: JSON.stringify(payload),
                },
              ],
            }),
          });

          const data = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            error?: { message?: string };
          };

          if (!response.ok) {
            respondJson(res, response.status, {
              speech: "天上的回声太远了，它只好先继续用自己的旧句子。",
              note: data.error?.message ?? "OpenRouter 请求失败。",
            });
            return;
          }

          const content = data.choices?.[0]?.message?.content ?? "";
          const parsed = parseOracleContent(content);

          respondJson(res, 200, parsed);
        } catch (error) {
          respondJson(res, 500, {
            speech: "有东西在天上卡住了，它暂时没学会那句新的话。",
            note: error instanceof Error ? error.message : "未知错误",
          });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [oracleProxy(mode)],
  server: {
    host: "0.0.0.0",
    port: 4173,
  },
  build: {
    chunkSizeWarningLimit: 1500,
  },
}));

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];

  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function respondJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseOracleContent(content: string): { speech: string; note?: string } {
  const cleaned = content.trim().replace(/^```json\s*/i, "").replace(/```$/i, "");

  try {
    const parsed = JSON.parse(cleaned) as { speech?: string; note?: string };
    return {
      speech: safeSentence(parsed.speech, "它低头喘了一口气，像在重新组织自己。"),
      note: parsed.note ? safeSentence(parsed.note, undefined) : undefined,
    };
  } catch {
    return {
      speech: safeSentence(content, "它低头喘了一口气，像在重新组织自己。"),
    };
  }
}

function safeSentence(value: string | undefined, fallback?: string): string {
  const trimmed = value?.replace(/\s+/g, " ").trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback ?? "";
}
