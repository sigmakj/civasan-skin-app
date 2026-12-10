import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

// 시바산 제품 목록. products.json 만 고치면 앱을 다시 빌드하지 않아도 추천이 바뀝니다.
type Product = {
  id: string; name: string; category: string; keyIngredients: string[];
  concerns: string[]; skinTypes: string[]; price: number; description: string; url: string;
};
const PRODUCTS_PATH = new URL("../products.json", import.meta.url);
const loadProducts = (): Product[] => JSON.parse(readFileSync(PRODUCTS_PATH, "utf8"));

// server/.env 파일이 있으면 읽어서 ANTHROPIC_API_KEY 등을 설정한다
const ENV_PATH = new URL("../.env", import.meta.url);
if (existsSync(ENV_PATH)) process.loadEnvFile(ENV_PATH);
if (!process.env.ANTHROPIC_API_KEY) console.warn("ANTHROPIC_API_KEY가 없어요. server/.env 파일에 키를 넣어 주세요.");

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 8 * 1024 * 1024; // base64 사진 최대 약 6MB
const client = new Anthropic(); // ANTHROPIC_API_KEY 환경 변수 사용

const Metric = z.object({ score: z.number(), note: z.string(), zones: z.array(z.string()) });
const ZONE_IDS = ["forehead", "eyes", "nose", "leftCheek", "rightCheek", "chin"] as const;
const Zone = z.object({
  zone: z.enum(ZONE_IDS),
  severity: z.number(), // 0 양호 · 1 가벼움 · 2 보통 · 3 집중 관리
  findings: z.array(z.string()),
  care: z.string(),
});
const RoutineStep = z.object({ step: z.string(), productId: z.string(), tip: z.string() });
const Analysis = z.object({
  valid: z.boolean(),
  invalidReason: z.string(),
  overall: z.number(),
  skinType: z.string(),
  skinAge: z.string(),
  summary: z.string(),
  photoQuality: z.object({
    score: z.number(),
    confidence: z.enum(["높음", "보통", "낮음"]),
    issues: z.array(z.string()),
  }),
  metrics: z.object({
    hydration: Metric, oil: Metric, pores: Metric, wrinkles: Metric, elasticity: Metric,
    pigmentation: Metric, redness: Metric, acne: Metric, texture: Metric, darkCircles: Metric, sensitivity: Metric,
  }),
  zones: z.array(Zone),
  topConcerns: z.array(z.object({ title: z.string(), zone: z.string(), why: z.string() })),
  routine: z.object({ morning: z.array(RoutineStep), evening: z.array(RoutineStep) }),
  goodIngredients: z.array(z.string()),
  avoidIngredients: z.array(z.string()),
  lifestyle: z.array(z.string()),
  seeDoctor: z.string(),
  recommendations: z.array(z.object({ productId: z.string(), reason: z.string(), when: z.string() })),
});
type AnalysisT = z.infer<typeof Analysis>;

function buildPrompt(age: string, concerns: string[], products: Product[]): string {
  return `당신은 스킨케어 브랜드 "시바산" 앱의 피부 분석 어시스턴트입니다. 첨부 사진은 사용자가 직접 올린 본인 얼굴 사진입니다.
사진에서 보이는 피부 상태만 관찰해 미용 관점의 참고용 분석을 해 주세요. 질병을 진단하지 말고, 의심되는 증상이 있으면 seeDoctor에 전문의 상담을 권하세요. 외모를 평가하거나 인종·성별을 추정하지 마세요.

사용자 정보: 나이대=${age || "미입력"}, 고민=${concerns.join(", ") || "없음"}

규칙:
- 사진에 사람의 얼굴 피부가 충분히 보이지 않으면 valid=false, invalidReason에 짧은 이유와 다시 찍는 방법을 쓰고 나머지는 빈 값/0으로 채우세요. 그 외에는 valid=true, invalidReason="".
- 피부과 상담실의 시진(눈으로 보는 진찰) 순서처럼 분석하세요: ① 사진 품질 확인 → ② 얼굴 부위별 관찰 → ③ 항목별 점수 → ④ 가장 중요한 고민 순위 → ⑤ 관리 계획. 사진에 실제로 보이는 근거만 쓰고, 보이지 않는 것은 추측하지 마세요.
- photoQuality: score 0~100, confidence는 분석 신뢰도("높음"/"보통"/"낮음"), issues는 정확도를 떨어뜨리는 요소(예: "조명이 노랗고 어두워요", "화장으로 결이 가려져요", "얼굴이 기울어 왼쪽 볼이 잘 안 보여요"). 문제가 없으면 빈 배열. 품질이 낮으면 해당 항목 점수는 보수적으로 매기세요.
- 점수(metrics.*.score, overall)는 0~100 정수, 높을수록 좋은 상태입니다. acne는 높을수록 트러블이 적음, redness는 높을수록 붉은기가 적음, darkCircles는 높을수록 다크서클이 옅음, sensitivity는 높을수록 진정된 상태, texture는 높을수록 결이 매끈함, elasticity는 높을수록 탄력이 좋음.
  기준: 85 이상 양호, 70~84 가벼운 관리, 55~69 관리 필요, 54 이하 집중 관리.
- metrics.*.note는 근거가 드러나는 25자 이내 문장(예: "코 옆 모공이 타원형으로 늘어났어요"), metrics.*.zones는 그 특징이 보이는 부위 id 목록(${ZONE_IDS.join(", ")}).
- zones: 위 6개 부위를 모두, 이 순서대로 한 번씩 쓰세요. severity는 0 양호, 1 가벼움, 2 보통, 3 집중 관리. findings는 그 부위에서 보이는 구체적인 관찰 1~3개(각 20자 이내), care는 그 부위 관리법 한 문장(30자 이내). 사진에서 잘 안 보이는 부위는 severity 0, findings에 "사진에서 잘 보이지 않아요".
- topConcerns: 가장 먼저 관리할 고민 1~3개를 중요한 순서로. title은 짧은 이름(예: "코·볼 모공 확장"), zone은 부위 이름(한국어), why는 사진 근거와 방치 시 영향 한 문장.
- 모든 텍스트는 친근한 한국어 해요체. summary는 2~3문장으로 피부 타입, 가장 큰 고민, 관리 방향을 담아요.
- routine은 아침·저녁 각각 3~5단계이며, 순서대로 시바산 제품으로 구성하세요. 각 단계: step은 단계 이름(예: "세안", "산도 정돈", "보습", "자외선 차단"), productId는 아래 목록의 id, tip은 이 사용자에게 맞춘 사용법 한 문장(30자 이내, 사용 빈도 포함 가능).
  목록에 맞는 제품이 없는 단계(예: 미온수 세안)만 productId를 ""로 두세요. 레티놀·각질·효소 제품은 저녁에, 자외선 차단 제품은 아침에 배치하세요.
- goodIngredients 3~5개, avoidIngredients 2~3개, lifestyle 2~3개.
- recommendations: 루틴에 쓴 제품 중 이 사용자에게 가장 중요한 2~4개를, 아래 시바산 제품 목록에서만 골라 productId에 그 id를 그대로 쓰세요. reason은 이 사용자의 분석 결과와 연결된 한 문장, when은 "아침", "저녁", "아침·저녁" 중 하나. 목록에 없는 제품은 절대 만들지 마세요.

시바산 제품 목록(JSON):
${JSON.stringify(products.map(({ url, ...p }) => p))}`;
}

async function analyze(imageBase64: string, mediaType: "image/jpeg" | "image/png", age: string, concerns: string[]) {
  const products = loadProducts();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high", format: betaZodOutputFormat(Analysis) },
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } },
        { type: "text", text: buildPrompt(age, concerns, products) },
      ],
    }],
  });

  if (response.stop_reason === "refusal") return { status: 422, body: { error: "refused", message: "이 사진은 분석할 수 없어요. 다른 사진으로 시도해 주세요." } };
  if (response.stop_reason === "max_tokens") return { status: 502, body: { error: "truncated", message: "결과가 너무 길어 끊겼어요. 다시 시도해 주세요." } };
  const result = response.parsed_output as AnalysisT | null;
  if (!result) return { status: 502, body: { error: "parse_failed", message: "결과를 정리하지 못했어요. 다시 시도해 주세요." } };

  // 모델이 고른 id를 실제 목록과 대조해서 없는 제품은 버린다
  const byId = new Map(products.map((p) => [p.id, p]));
  const recommendations = result.recommendations
    .filter((r) => byId.has(r.productId))
    .map((r) => ({ ...r, product: byId.get(r.productId)! }));
  const withProduct = (steps: z.infer<typeof RoutineStep>[]) =>
    steps.map((st) => ({ ...st, productId: byId.has(st.productId) ? st.productId : "", product: byId.get(st.productId) ?? null }));
  const routine = { morning: withProduct(result.routine.morning), evening: withProduct(result.routine.evening) };
  // 부위는 정해진 순서로, 지표의 부위 id는 아는 것만 남긴다
  const zoneSet = new Set<string>(ZONE_IDS);
  const zones = ZONE_IDS.map((id) => result.zones.find((z) => z.zone === id)).filter((z) => z !== undefined);
  const metrics = Object.fromEntries(
    Object.entries(result.metrics).map(([k, m]) => [k, { ...m, zones: m.zones.filter((id) => zoneSet.has(id)) }]),
  );
  return { status: 200, body: { ...result, metrics, zones, routine, recommendations } };
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type, x-app-token",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<any> {
  let size = 0; const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw Object.assign(new Error("too large"), { status: 413 });
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

// 공개 서버로 올렸을 때 API 사용량이 새지 않도록 하는 최소한의 보호
// APP_TOKEN: 설정하면 앱이 같은 값을 x-app-token 헤더로 보내야 분석이 돼요.
// RATE_LIMIT_PER_HOUR: IP 하나당 한 시간 분석 횟수 (기본 20).
const APP_TOKEN = process.env.APP_TOKEN ?? "";
const RATE_LIMIT = Number(process.env.RATE_LIMIT_PER_HOUR ?? 20);
const hits = new Map<string, number[]>();
function allow(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (recent.length >= RATE_LIMIT) { hits.set(ip, recent); return false; }
  recent.push(now); hits.set(ip, recent);
  return true;
}
const clientIp = (req: IncomingMessage) =>
  String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";

createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return send(res, 204, {});
    if (req.method === "GET" && req.url === "/health") return send(res, 200, { ok: true });
    if (req.method === "GET" && req.url === "/products") return send(res, 200, loadProducts());
    if (req.method === "POST" && req.url === "/analyze") {
      if (APP_TOKEN && req.headers["x-app-token"] !== APP_TOKEN) return send(res, 401, { error: "unauthorized", message: "앱 인증에 실패했어요. 앱을 최신 버전으로 업데이트해 주세요." });
      if (!allow(clientIp(req))) return send(res, 429, { error: "rate_limited", message: "짧은 시간에 분석을 너무 많이 했어요. 잠시 후 다시 시도해 주세요." });
      const body = await readJson(req);
      const image = typeof body?.imageBase64 === "string" ? body.imageBase64 : "";
      if (!image) return send(res, 400, { error: "no_image", message: "사진이 없어요." });
      const mediaType = body.mediaType === "image/png" ? "image/png" : "image/jpeg";
      const age = typeof body.age === "string" ? body.age.slice(0, 20) : "";
      const concerns = Array.isArray(body.concerns) ? body.concerns.filter((c: unknown) => typeof c === "string").slice(0, 10) : [];
      const out = await analyze(image, mediaType, age, concerns);
      return send(res, out.status, out.body);
    }
    send(res, 404, { error: "not_found" });
  } catch (err) {
    if ((err as { status?: number }).status === 413) return send(res, 413, { error: "too_large", message: "사진 용량이 너무 커요." });
    if (err instanceof Anthropic.RateLimitError) return send(res, 429, { error: "rate_limited", message: "요청이 많아요. 잠시 후 다시 시도해 주세요." });
    if (err instanceof Anthropic.BadRequestError) { console.error(err.message); return send(res, 400, { error: "bad_request", message: "사진을 읽을 수 없어요. 다른 사진으로 시도해 주세요." }); }
    if (err instanceof Anthropic.APIError) { console.error(err.status, err.message); return send(res, 502, { error: "upstream", message: "AI 서버에 일시적인 문제가 있어요. 다시 시도해 주세요." }); }
    console.error(err);
    send(res, 500, { error: "server", message: "서버 오류가 났어요." });
  }
}).listen(PORT, () => console.log(`시바산 분석 서버: http://localhost:${PORT}`));
