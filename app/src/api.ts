import type { Analysis } from "./types";

// 분석 서버 주소. 실행 전에 .env 파일에 EXPO_PUBLIC_API_URL=http://<컴퓨터 IP>:8787 처럼 넣어 주세요.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787").replace(/\/$/, "");

// 서버에 APP_TOKEN을 설정했다면 같은 값을 EXPO_PUBLIC_APP_TOKEN에 넣어 주세요.
const APP_TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN ?? "";

export class ApiError extends Error {}

export async function analyzeSkin(input: {
  imageBase64: string; age: string; concerns: string[]; signal?: AbortSignal;
}): Promise<Analysis> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(APP_TOKEN ? { "x-app-token": APP_TOKEN } : {}) },
      body: JSON.stringify({ imageBase64: input.imageBase64, mediaType: "image/jpeg", age: input.age, concerns: input.concerns }),
      signal: input.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(`분석 서버(${API_URL})에 연결할 수 없어요. 서버가 켜져 있는지, 주소가 맞는지 확인해 주세요.`);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(body?.message ?? `서버 오류가 났어요 (${res.status}).`);
  return body as Analysis;
}
