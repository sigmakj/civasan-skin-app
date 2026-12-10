import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { analyzeSkin, ApiError } from "./src/api";
import { EXAMPLE } from "./src/example";
import { clamp, SEVERITY, sevColor, tone, useTheme, won, word, type Theme } from "./src/theme";
import { METRICS, ZONE_NAMES, type Analysis, type RoutineStep, type Zone, type ZoneId } from "./src/types";

const AGES = ["10대", "20대", "30대", "40대", "50대 이상"];
const CONCERNS = ["건조함", "번들거림", "여드름·트러블", "넓은 모공", "잡티·기미", "주름·탄력", "붉은기·민감"];

type Photo = { uri: string; base64: string };

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const t = useTheme();
  const s = useMemo(() => makeStyles(t), [t]);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [age, setAge] = useState("");
  const [concerns, setConcerns] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  async function pick(fromCamera: boolean) {
    setError("");
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(fromCamera ? "카메라 권한이 필요해요. 설정에서 허용해 주세요." : "사진 접근 권한이 필요해요. 설정에서 허용해 주세요.");
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"], allowsEditing: true, aspect: [3, 4], quality: 1,
      cameraType: ImagePicker.CameraType.front,
    };
    const r = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled || !r.assets?.[0]) return;
    // 업로드 용량을 줄이려고 긴 변 1280px JPEG로 줄인다
    const a = r.assets[0];
    const resize = (a.width ?? 0) >= (a.height ?? 0) ? { width: 1280 } : { height: 1280 };
    const img = await ImageManipulator.manipulate(a.uri).resize(resize).renderAsync();
    const saved = await img.saveAsync({ base64: true, compress: 0.85, format: SaveFormat.JPEG });
    if (!saved.base64) { setError("사진을 읽지 못했어요. 다른 사진을 골라 주세요."); return; }
    setPhoto({ uri: saved.uri, base64: saved.base64 });
  }

  async function run() {
    if (!photo) return;
    setError(""); setBusy(true);
    ctl.current = new AbortController();
    try {
      const r = await analyzeSkin({ imageBase64: photo.base64, age, concerns, signal: ctl.current.signal });
      if (!r.valid) setError(r.invalidReason || "얼굴 피부가 잘 보이는 사진으로 다시 시도해 주세요.");
      else { setResult(r); setTimeout(() => scroll.current?.scrollTo({ y: 0, animated: true }), 50); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(e instanceof ApiError ? e.message : "일시적인 오류가 났어요. 다시 시도해 주세요.");
    } finally { setBusy(false); }
  }

  const toggle = (c: string) => setConcerns((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <StatusBar style="auto" />
      <ScrollView ref={scroll} contentContainerStyle={s.page}>
        <View style={s.brand}>
          <View style={s.logo}><Image source={require("./assets/logo-mark.png")} style={s.logoImg} accessibilityLabel="시바산 로고" /></View>
          <View>
            <Text style={s.brandName}>CIVASAN</Text>
            <Text style={s.brandSub}>시바산 AI 피부 진단</Text>
          </View>
        </View>

        {result ? (
          <Report r={result} t={t} s={s} onReset={() => { setResult(null); setPhoto(null); }} />
        ) : (
          <>
            <View>
              <Text style={s.h1}>사진 한 장으로 보는 내 피부 상태</Text>
              <Text style={s.lead}>얼굴 사진을 올리면 AI가 7가지 항목을 분석하고, 내 피부에 맞는 시바산 제품을 추천해요.</Text>
            </View>

            <View style={s.panel}>
              <Text style={s.label}>1. 얼굴 사진</Text>
              <View style={s.photoBox}>
                {photo ? <Image source={{ uri: photo.uri }} style={s.photo} accessibilityLabel="선택한 얼굴 사진" />
                  : <Text style={s.muted}>맨얼굴, 밝은 자연광, 정면 사진이 가장 정확해요.</Text>}
              </View>
              <View style={s.row}>
                <Btn s={s} label="사진 찍기" onPress={() => pick(true)} />
                <Btn s={s} label="앨범에서 고르기" onPress={() => pick(false)} />
              </View>

              <Text style={s.label}>2. 나이대 (선택)</Text>
              <View style={s.chips}>
                {AGES.map((a) => <Chip key={a} s={s} label={a} on={age === a} onPress={() => setAge(age === a ? "" : a)} />)}
              </View>

              <Text style={s.label}>3. 요즘 고민 (여러 개 선택)</Text>
              <View style={s.chips}>
                {CONCERNS.map((c) => <Chip key={c} s={s} label={c} on={concerns.includes(c)} onPress={() => toggle(c)} />)}
              </View>

              {busy ? (
                <View style={s.row}>
                  <View style={[s.status, { flex: 1 }]}><ActivityIndicator color={t.accent} /><Text style={s.muted}>  사진을 분석하는 중이에요 (최대 1분)</Text></View>
                  <Btn s={s} label="중지" onPress={() => ctl.current?.abort()} />
                </View>
              ) : (
                <Btn s={s} primary label="AI 피부 분석 시작" disabled={!photo} onPress={run} />
              )}
              {error ? <Text style={s.error}>{error}</Text> : null}
              <Pressable onPress={() => setResult(EXAMPLE)} accessibilityRole="button">
                <Text style={s.link}>예시 결과 먼저 보기</Text>
              </Pressable>
            </View>
          </>
        )}

        <Text style={s.disclaimer}>
          시바산 피부 진단은 사진을 바탕으로 한 참고용 AI 분석이며, 의학적 진단이나 치료를 대신하지 않아요. 조명, 카메라, 화장 상태에 따라 결과가 달라질 수 있어요. 통증, 출혈, 빠르게 변하는 점이나 병변, 심한 염증이 있다면 피부과 전문의와 상담하세요. 사진은 분석에만 쓰이고 저장되지 않아요. 제품 가격은 공식몰 표시 가격 기준이며 바뀔 수 있어요.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

type S = ReturnType<typeof makeStyles>;

function Report({ r, t, s, onReset }: { r: Analysis; t: Theme; s: S; onReset: () => void }) {
  const o = clamp(r.overall);
  return (
    <View style={{ gap: 16 }}>
      <View style={s.panel}>
        <View style={s.scoreRow}>
          <View style={[s.scoreCircle, { borderColor: tone(t, o) }]}>
            <Text style={s.scoreNum}>{o}</Text>
            <Text style={s.mutedSmall}>종합 점수</Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[s.pill, r.example && s.pillEx]}>{r.example ? "예시 결과" : "AI 분석 결과"}</Text>
            <Text style={s.h2}>{r.skinType}</Text>
            <Text style={s.mutedSmall}>피부 나이: {r.skinAge}</Text>
          </View>
        </View>
        <Text style={s.body}>{r.summary}</Text>
      </View>

      {r.photoQuality ? (
        <View style={[s.panel, { gap: 6 }]}>
          <View style={s.metricTop}>
            <Text style={s.label}>사진 품질 · 분석 신뢰도</Text>
            <Text style={[s.tag, r.photoQuality.confidence === "낮음" && { color: t.bad }]}>신뢰도 {r.photoQuality.confidence}</Text>
          </View>
          {r.photoQuality.issues.length === 0
            ? <Text style={s.small}>조명과 각도가 좋아서 정확하게 분석했어요.</Text>
            : r.photoQuality.issues.map((x, i) => <Text key={i} style={s.small}>• {x}</Text>)}
          {r.photoQuality.confidence === "낮음" ? <Text style={[s.small, { color: t.bad }]}>밝은 자연광에서 맨얼굴 정면으로 다시 찍으면 더 정확해요.</Text> : null}
        </View>
      ) : null}

      {r.topConcerns?.length ? (
        <View style={s.panel}>
          <Text style={s.label}>가장 먼저 관리할 고민</Text>
          {r.topConcerns.map((c, i) => (
            <View key={i} style={s.routineStep}>
              <Text style={s.stepNum}>{i + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[s.body, { fontWeight: "700" }]}>{c.title} <Text style={s.mutedSmall}>· {c.zone}</Text></Text>
                <Text style={s.small}>{c.why}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {r.zones?.length ? (
        <View style={s.panel}>
          <Text style={s.label}>부위별 분석</Text>
          <FaceMap zones={r.zones} t={t} s={s} />
          {r.zones.map((z) => (
            <View key={z.zone} style={s.zoneRow}>
              <View style={s.metricTop}>
                <Text style={[s.body, { fontWeight: "700" }]}>{ZONE_NAMES[z.zone] ?? z.zone}</Text>
                <Text style={[s.sevChip, { borderColor: sevColor(t, z.severity), color: sevColor(t, z.severity) }]}>{SEVERITY[Math.max(0, Math.min(3, z.severity))]}</Text>
              </View>
              {z.findings.map((f, i) => <Text key={i} style={s.small}>• {f}</Text>)}
              {z.care ? <Text style={s.mutedSmall}>관리: {z.care}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      <View style={s.panel}>
        <Text style={s.label}>항목별 상태 ({METRICS.filter(([k]) => r.metrics?.[k]).length}개 지표)</Text>
        {METRICS.filter(([k]) => r.metrics?.[k]).map(([k, name]) => {
          const m = r.metrics[k]!;
          const v = clamp(m.score);
          const where = (m.zones ?? []).map((id) => ZONE_NAMES[id as ZoneId]).filter(Boolean).join(", ");
          return (
            <View key={k} style={{ gap: 4 }}>
              <View style={s.metricTop}>
                <Text style={s.body}>{name} · <Text style={{ color: tone(t, v) }}>{word(v)}</Text></Text>
                <Text style={s.mono}>{v}/100</Text>
              </View>
              <View style={s.bar}><View style={[s.barFill, { width: `${v}%`, backgroundColor: tone(t, v) }]} /></View>
              <Text style={s.mutedSmall}>{m.note}{where ? ` (${where})` : ""}</Text>
            </View>
          );
        })}
        <Text style={s.mutedSmall}>점수 기준: 85 이상 양호 · 70~84 가벼운 관리 · 55~69 관리 필요 · 54 이하 집중 관리</Text>
      </View>

      <View style={s.panel}>
        <Text style={s.label}>내 피부에 맞는 시바산 제품</Text>
        {r.recommendations.length === 0 ? <Text style={s.muted}>이번 결과에 맞는 추천 제품이 없어요.</Text> : null}
        {r.recommendations.map((rec) => (
          <View key={rec.productId} style={s.product}>
            <View style={s.metricTop}>
              <Text style={s.tag}>{rec.product.category}</Text>
              <Text style={s.mutedSmall}>{rec.when}</Text>
            </View>
            <Text style={s.productName}>{rec.product.name}</Text>
            <Text style={s.body}>{rec.reason}</Text>
            {rec.product.keyIngredients.length ? <Text style={s.mutedSmall}>주요 성분: {rec.product.keyIngredients.join(", ")}</Text> : null}
            <View style={s.metricTop}>
              <Text style={s.price}>{won(rec.product.price)}</Text>
              {rec.product.url ? (
                <Pressable onPress={() => Linking.openURL(rec.product.url)} accessibilityRole="link">
                  <Text style={s.link}>공식몰에서 보기</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </View>

      <View style={s.panel}>
        <Text style={s.label}>시바산 추천 루틴</Text>
        <View style={{ gap: 10 }}>
          <Routine s={s} title="아침" items={r.routine?.morning} />
          <Routine s={s} title="저녁" items={r.routine?.evening} />
        </View>
        <Text style={s.label}>잘 맞는 성분</Text>
        <View style={s.chips}>{r.goodIngredients.map((g) => <Text key={g} style={s.tag}>{g}</Text>)}</View>
        <Text style={s.label}>피하면 좋은 성분</Text>
        <View style={s.chips}>{r.avoidIngredients.map((g) => <Text key={g} style={s.tagAvoid}>{g}</Text>)}</View>
        <Text style={s.label}>생활 습관 팁</Text>
        {r.lifestyle.map((l) => <Text key={l} style={s.body}>• {l}</Text>)}
        {r.seeDoctor ? (
          <View style={s.doctor}>
            <Text style={[s.body, { fontWeight: "700" }]}>전문의 상담이 필요할 때</Text>
            <Text style={s.body}>{r.seeDoctor}</Text>
          </View>
        ) : null}
      </View>

      <Btn s={s} primary label="다시 진단하기" onPress={onReset} />
    </View>
  );
}

// 얼굴 윤곽 위에 부위별 상태를 점으로 표시
const ZONE_POS: Record<ZoneId, { left: string; top: string }> = {
  forehead: { left: "50%", top: "16%" }, eyes: { left: "50%", top: "37%" }, nose: { left: "50%", top: "54%" },
  leftCheek: { left: "24%", top: "58%" }, rightCheek: { left: "76%", top: "58%" }, chin: { left: "50%", top: "86%" },
};
function FaceMap({ zones, t, s }: { zones: Zone[]; t: Theme; s: S }) {
  return (
    <View style={s.faceWrap} accessibilityLabel="부위별 상태 얼굴 지도">
      <View style={s.faceOval}>
        {zones.map((z) => {
          const pos = ZONE_POS[z.zone];
          if (!pos) return null;
          return (
            <View key={z.zone} style={[s.faceDot, { left: pos.left as `${number}%`, top: pos.top as `${number}%` }]}>
              <View style={[s.faceDotInner, { backgroundColor: sevColor(t, z.severity) }]} />
              <Text style={s.faceLabel}>{ZONE_NAMES[z.zone]}</Text>
            </View>
          );
        })}
      </View>
      <View style={[s.row, { justifyContent: "center", gap: 14 }]}>
        {[0, 2, 3].map((n) => (
          <View key={n} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View style={[s.faceDotInner, { backgroundColor: sevColor(t, n) }]} />
            <Text style={s.mutedSmall}>{n === 0 ? "양호·가벼움" : SEVERITY[n]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Routine({ s, title, items }: { s: S; title: string; items?: RoutineStep[] }) {
  const total = (items ?? []).reduce<Record<string, number>>((acc, x) => (x.product ? { ...acc, [x.product.id]: x.product.price } : acc), {});
  const sum = Object.values(total).reduce((a, b) => a + b, 0);
  return (
    <View style={s.routine}>
      <Text style={[s.body, { fontWeight: "700", marginBottom: 6 }]}>{title}</Text>
      {(items ?? []).map((x, i) => (
        <View key={i} style={s.routineStep}>
          <Text style={s.stepNum}>{i + 1}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.mutedSmall}>{x.step}</Text>
            {x.product ? (
              <Pressable disabled={!x.product.url} onPress={() => x.product?.url && Linking.openURL(x.product.url)} accessibilityRole="link">
                <Text style={s.stepProduct}>{x.product.name}</Text>
              </Pressable>
            ) : null}
            {x.tip ? <Text style={s.small}>{x.tip}</Text> : null}
          </View>
        </View>
      ))}
      {sum > 0 ? <Text style={[s.mutedSmall, { marginTop: 6 }]}>{title} 루틴 제품 합계 {won(sum)}</Text> : null}
    </View>
  );
}

function Btn({ s, label, onPress, primary, disabled }: { s: S; label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [s.btn, primary && s.btnPrimary, (disabled || pressed) && { opacity: disabled ? 0.45 : 0.8 }]}>
      <Text style={[s.btnText, primary && s.btnTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

function Chip({ s, label, on, onPress }: { s: S; label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (t: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: t.bg },
  page: { padding: 16, paddingBottom: 40, gap: 16 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#111111", alignItems: "center", justifyContent: "center" },
  logoImg: { width: 26, height: 26 },
  brandName: { color: t.ink, fontSize: 17, fontWeight: "300", letterSpacing: 5 },
  brandSub: { color: t.muted, fontSize: 11, letterSpacing: 0.5 },
  h1: { color: t.ink, fontSize: 24, fontWeight: "700", lineHeight: 32 },
  h2: { color: t.ink, fontSize: 19, fontWeight: "700" },
  lead: { color: t.muted, fontSize: 15, lineHeight: 22, marginTop: 6 },
  panel: { backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  label: { color: t.muted, fontSize: 12, fontWeight: "600", letterSpacing: 0.5 },
  photoBox: { minHeight: 200, borderRadius: 14, borderWidth: 1.5, borderStyle: "dashed", borderColor: t.line, backgroundColor: t.bg, alignItems: "center", justifyContent: "center", overflow: "hidden", padding: 0 },
  photo: { width: "100%", aspectRatio: 3 / 4 },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: t.line },
  chipOn: { backgroundColor: t.accentSoft, borderColor: t.accent },
  chipText: { color: t.muted, fontSize: 13 },
  chipTextOn: { color: t.ink, fontWeight: "600" },
  btn: { flexGrow: 1, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, alignItems: "center" },
  btnPrimary: { backgroundColor: t.accent, borderColor: t.accent },
  btnText: { color: t.ink, fontSize: 15, fontWeight: "500" },
  btnTextPrimary: { color: t.onAccent, fontWeight: "700" },
  status: { flexDirection: "row", alignItems: "center" },
  error: { color: t.bad, fontSize: 14 },
  link: { color: t.accent, fontSize: 14, fontWeight: "600", textAlign: "center" },
  muted: { color: t.muted, fontSize: 14, textAlign: "center", padding: 16 },
  mutedSmall: { color: t.muted, fontSize: 13 },
  body: { color: t.ink, fontSize: 15, lineHeight: 22 },
  small: { color: t.ink, fontSize: 14, lineHeight: 21 },
  mono: { color: t.muted, fontSize: 13, fontVariant: ["tabular-nums"] },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  scoreCircle: { width: 100, height: 100, borderRadius: 50, borderWidth: 8, alignItems: "center", justifyContent: "center" },
  scoreNum: { color: t.ink, fontSize: 28, fontWeight: "700", fontVariant: ["tabular-nums"] },
  pill: { alignSelf: "flex-start", backgroundColor: t.accentSoft, color: t.accent, fontSize: 12, fontWeight: "700", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
  pillEx: { backgroundColor: "transparent", borderWidth: 1, borderColor: t.warm, color: t.warm },
  metricTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  bar: { height: 8, borderRadius: 99, backgroundColor: t.bg, borderWidth: 1, borderColor: t.line, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 99 },
  product: { backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 6 },
  productName: { color: t.ink, fontSize: 16, fontWeight: "700" },
  price: { color: t.ink, fontSize: 15, fontWeight: "700", fontVariant: ["tabular-nums"] },
  tag: { color: t.ink, fontSize: 13, backgroundColor: t.accentSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: "hidden" },
  tagAvoid: { color: t.muted, fontSize: 13, borderWidth: 1, borderColor: t.line, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, textDecorationLine: "line-through" },
  routine: { backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 8 },
  routineStep: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: t.accentSoft, color: t.accent, fontSize: 12, fontWeight: "700", textAlign: "center", lineHeight: 22, overflow: "hidden" },
  stepProduct: { color: t.accent, fontSize: 15, fontWeight: "700" },
  zoneRow: { gap: 3, paddingTop: 10, borderTopWidth: 1, borderTopColor: t.line },
  sevChip: { fontSize: 12, fontWeight: "700", borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  faceWrap: { alignItems: "center", gap: 10, paddingVertical: 6 },
  faceOval: { width: 200, height: 260, borderRadius: 100, borderWidth: 1.5, borderColor: t.line, backgroundColor: t.bg },
  faceDot: { position: "absolute", width: 80, marginLeft: -40, marginTop: -9, alignItems: "center", gap: 2 },
  faceDotInner: { width: 14, height: 14, borderRadius: 7 },
  faceLabel: { color: t.muted, fontSize: 11 },
  doctor: { borderLeftWidth: 3, borderLeftColor: t.warm, backgroundColor: t.bg, padding: 12, borderRadius: 8, gap: 2 },
  disclaimer: { color: t.muted, fontSize: 12, lineHeight: 18, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 14 },
});
