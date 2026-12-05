import { useColorScheme } from "react-native";

const light = {
  bg: "#F3F5F4", surface: "#FFFFFF", ink: "#18201E", muted: "#5E6B67", line: "#DCE3E0",
  accent: "#1F6B5C", accentSoft: "#DDEEE9", onAccent: "#FFFFFF", warm: "#C26A4A",
  good: "#2E8B57", warn: "#B07E14", bad: "#C0453A",
};
const dark: typeof light = {
  bg: "#101614", surface: "#18201E", ink: "#E7EEEB", muted: "#9AA9A4", line: "#2B3633",
  accent: "#5FBFA8", accentSoft: "#1D3530", onAccent: "#0D1412", warm: "#E08D6D",
  good: "#5CC48A", warn: "#E0B04A", bad: "#E57368",
};
export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === "dark" ? dark : light);

export const tone = (t: Theme, n: number) => (n >= 75 ? t.good : n >= 55 ? t.warn : t.bad);
export const word = (n: number) => (n >= 75 ? "좋음" : n >= 55 ? "보통" : "관리 필요");
export const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
