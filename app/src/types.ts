export type Metric = { score: number; note: string; zones?: string[] };
export type ZoneId = "forehead" | "eyes" | "nose" | "leftCheek" | "rightCheek" | "chin";
export type Zone = { zone: ZoneId; severity: number; findings: string[]; care: string };
export const ZONE_NAMES: Record<ZoneId, string> = {
  forehead: "이마", eyes: "눈가", nose: "코", leftCheek: "왼쪽 볼", rightCheek: "오른쪽 볼", chin: "턱",
};
export type Product = {
  id: string; name: string; category: string; keyIngredients: string[];
  concerns: string[]; skinTypes: string[]; price: number; description: string; url: string;
};
export type RoutineStep = { step: string; productId: string; tip: string; product: Product | null };
export type Recommendation = { productId: string; reason: string; when: string; product: Product };
export type Analysis = {
  valid: boolean;
  invalidReason: string;
  overall: number;
  skinType: string;
  skinAge: string;
  summary: string;
  photoQuality?: { score: number; confidence: "높음" | "보통" | "낮음"; issues: string[] };
  metrics: Partial<Record<MetricKey, Metric>>;
  zones?: Zone[];
  topConcerns?: { title: string; zone: string; why: string }[];
  routine: { morning: RoutineStep[]; evening: RoutineStep[] };
  goodIngredients: string[];
  avoidIngredients: string[];
  lifestyle: string[];
  seeDoctor: string;
  recommendations: Recommendation[];
  example?: boolean;
};
export type MetricKey =
  | "hydration" | "oil" | "pores" | "wrinkles" | "elasticity"
  | "pigmentation" | "redness" | "acne" | "texture" | "darkCircles" | "sensitivity";
export const METRICS: [MetricKey, string][] = [
  ["hydration", "수분"], ["oil", "유분 균형"], ["pores", "모공"], ["texture", "피부결·각질"],
  ["wrinkles", "주름"], ["elasticity", "탄력"], ["pigmentation", "색소·잡티"], ["redness", "붉은기"],
  ["acne", "트러블"], ["darkCircles", "다크서클"], ["sensitivity", "진정 상태"],
];
