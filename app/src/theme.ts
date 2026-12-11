import { useColorScheme } from "react-native";

const light = {
  bg: "#F7F6F3", surface: "#FFFFFF", ink: "#111111", muted: "#6B6A66", line: "#E2E0DA",
  accent: "#111111", accentSoft: "#ECEBE7", onAccent: "#FFFFFF", warm: "#B5653F",
  good: "#2E8B57", warn: "#B07E14", bad: "#C0453A",
};
const dark: typeof light = {
  bg: "#101010", surface: "#1A1A19", ink: "#EDEDEA", muted: "#A3A29D", line: "#2E2E2C",
  accent: "#EDEDEA", accentSoft: "#2A2A28", onAccent: "#111111", warm: "#E0956F",
  good: "#5CC48A", warn: "#E0B04A", bad: "#E57368",
};
export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === "dark" ? dark : light);

export const tone = (t: Theme, n: number) => (n >= 70 ? t.good : n >= 55 ? t.warn : t.bad);
export const word = (n: number) => (n >= 85 ? "양호" : n >= 70 ? "가벼운 관리" : n >= 55 ? "관리 필요" : "집중 관리");
export const SEVERITY = ["양호", "가벼움", "보통", "집중 관리"];
export const sevColor = (t: Theme, n: number) => (n <= 0 ? t.good : n === 1 ? t.good : n === 2 ? t.warn : t.bad);
export const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
