export type Metric = { score: number; note: string };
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
  metrics: Record<MetricKey, Metric>;
  routine: { morning: RoutineStep[]; evening: RoutineStep[] };
  goodIngredients: string[];
  avoidIngredients: string[];
  lifestyle: string[];
  seeDoctor: string;
  recommendations: Recommendation[];
  example?: boolean;
};
export type MetricKey = "hydration" | "oil" | "pores" | "wrinkles" | "pigmentation" | "acne" | "sensitivity";
export const METRICS: [MetricKey, string][] = [
  ["hydration", "수분"], ["oil", "유분 균형"], ["pores", "모공"], ["wrinkles", "주름·탄력"],
  ["pigmentation", "톤·색소"], ["acne", "트러블"], ["sensitivity", "진정 상태"],
];
