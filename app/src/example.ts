import type { Analysis, Product, RoutineStep } from "./types";

// 서버 없이 화면을 둘러볼 때 쓰는 예시 결과. 제품 정보는 server/products.json 에서 가져왔어요.
const P: Record<string, Product> = {
  "noraxis-first": {
    "id": "noraxis-first",
    "name": "시바산 노락시스 퍼스트씬 세정워터 300ml",
    "category": "클렌저",
    "keyIngredients": [
      "베타인",
      "소듐하이알루로네이트"
    ],
    "concerns": [
      "민감",
      "트러블 후 자국",
      "색소"
    ],
    "skinTypes": [
      "민감성",
      "모든 피부"
    ],
    "price": 176000,
    "description": "예민한 피부를 순하게 닦아내는 세정 워터 (노락시스 색소 관리 1단계)",
    "url": "https://sbuthetic.com/shop_view/?idx=99"
  },
  "noraxis-second": {
    "id": "noraxis-second",
    "name": "시바산 노락시스 세컨드씬 산도조절워터 300ml",
    "category": "토너",
    "keyIngredients": [
      "소듐하이알루로네이트",
      "센텔라"
    ],
    "concerns": [
      "pH 불균형",
      "열감",
      "트러블 후 자국",
      "색소"
    ],
    "skinTypes": [
      "모든 피부"
    ],
    "price": 176000,
    "description": "피부 산도를 맞추고 열·산화 스트레스를 관리하는 워터 (노락시스 2단계)",
    "url": "https://sbuthetic.com/shop_view/?idx=103"
  },
  "noraxis-polvo": {
    "id": "noraxis-polvo",
    "name": "시바산 노락시스 폴보 세정효소 100g",
    "category": "효소 클렌저",
    "keyIngredients": [
      "파파야",
      "센텔라"
    ],
    "concerns": [
      "트러블 후 색소침착",
      "모공",
      "각질",
      "열감"
    ],
    "skinTypes": [
      "지성",
      "복합성",
      "모든 피부"
    ],
    "price": 132000,
    "description": "염증 후 색소침착과 열 받은 피부를 위한 효소 파우더 딥클렌저",
    "url": "https://sbuthetic.com/shop_view/?idx=98"
  },
  "balsam-personal-kit": {
    "id": "balsam-personal-kit",
    "name": "시바산 발삼 퍼스널 키트",
    "category": "홈케어 키트",
    "keyIngredients": [
      "소듐하이알루로네이트",
      "베타인",
      "판테놀",
      "가수분해콜라겐",
      "시어버터",
      "센텔라"
    ],
    "concerns": [
      "건조",
      "수분 부족",
      "속당김"
    ],
    "skinTypes": [
      "건성",
      "수부지",
      "복합성"
    ],
    "price": 137000,
    "description": "수분 보유력을 높여 주는 3단계 수분 집중 홈케어 키트",
    "url": "https://sbuthetic.com/shop_view/?idx=100"
  },
  "ph-derma-gel": {
    "id": "ph-derma-gel",
    "name": "시바산 PH 더마 수딩겔",
    "category": "수딩젤",
    "keyIngredients": [],
    "concerns": [
      "열감",
      "붉은기",
      "트러블"
    ],
    "skinTypes": [
      "지성",
      "민감성",
      "모든 피부"
    ],
    "price": 88000,
    "description": "열감과 자극을 가라앉히는 진정 젤",
    "url": "https://sbuthetic.com/shop_view/?idx=143"
  },
  "cypress-sun": {
    "id": "cypress-sun",
    "name": "시바산 사이프레스 UVA 썬 리듀서",
    "category": "선케어",
    "keyIngredients": [],
    "concerns": [
      "자외선",
      "색소 예방",
      "광노화 예방"
    ],
    "skinTypes": [
      "모든 피부"
    ],
    "price": 63000,
    "description": "UVA 차단에 초점을 둔 자외선 차단 제품",
    "url": "https://sbuthetic.com/shop_view/?idx=141"
  },
  "mess-cream-35": {
    "id": "mess-cream-35",
    "name": "시바산 시조피린 셀룰러 메쓰크림 35ml",
    "category": "크림",
    "keyIngredients": [
      "글리세린",
      "소듐하이알루로네이트",
      "폴리펩타이드",
      "센텔라",
      "올리고펩타이드"
    ],
    "concerns": [
      "민감",
      "자극",
      "건조",
      "장벽 약화"
    ],
    "skinTypes": [
      "건성",
      "민감성",
      "모든 피부"
    ],
    "price": 127000,
    "description": "연고 타입의 고보습 크림. 예민해지고 자극받은 건조한 피부용",
    "url": "https://sbuthetic.com/about/?idx=95"
  }
};

const step = (step: string, productId: string, tip: string): RoutineStep => ({ step, productId, tip, product: P[productId] ?? null });

export const EXAMPLE: Analysis = {
  example: true, valid: true, invalidReason: "",
  overall: 72, skinType: "수부지 (수분 부족형 지성)", skinAge: "실제 나이와 비슷",
  summary: "T존 유분은 많은 편이지만 볼 쪽은 수분이 부족해 보여요. 코 주변 모공이 눈에 띄고, 턱 라인에 작은 트러블이 몇 개 있어요.",
  photoQuality: { score: 82, confidence: "높음", issues: ["실내 조명이 약간 노랗게 들어갔어요."] },
  topConcerns: [
    { title: "볼 속건조", zone: "leftCheek", why: "양 볼 수분이 가장 낮고, 건조가 길어지면 잔주름과 예민함으로 이어지기 쉬워요." },
    { title: "턱 라인 트러블", zone: "chin", why: "염증성 트러블 2~3개가 있어 자국이 남기 전에 진정이 먼저예요." },
    { title: "코 모공·피지", zone: "nose", why: "T존 유분이 모공을 넓어 보이게 하고 있어요." },
  ],
  zones: [
    { zone: "forehead", severity: 1, findings: ["광택이 강한 편", "작은 면포가 드문드문"], care: "아침 세안은 가볍게, 유분이 많은 날은 효소 세안을 이마까지 넓혀요." },
    { zone: "eyes", severity: 1, findings: ["눈가 잔건조와 미세 잔주름", "옅은 다크서클"], care: "자외선 차단을 눈가 가까이까지 꼼꼼히 발라요." },
    { zone: "nose", severity: 2, findings: ["모공이 도드라짐", "블랙헤드가 보여요"], care: "주 2회 효소 세안으로 모공 속 각질을 정리해요." },
    { zone: "leftCheek", severity: 2, findings: ["속건조로 결이 거칠어 보여요", "옅은 트러블 자국"], care: "저녁에 수분 집중 단계를 넉넉히 발라요." },
    { zone: "rightCheek", severity: 1, findings: ["왼쪽보다 건조가 덜해요"], care: "왼쪽과 같은 수분 관리를 이어가요." },
    { zone: "chin", severity: 2, findings: ["염증성 트러블 2~3개", "주변이 살짝 붉어요"], care: "진정 젤을 트러블 부위에 얇게 덧바르고 손으로 만지지 않아요." },
  ],
  metrics: {
    hydration: { score: 58, note: "볼과 눈가에 잔건조가 보여요.", zones: ["leftCheek", "rightCheek", "eyes"] },
    oil: { score: 52, note: "이마와 코에 광택이 강해요.", zones: ["forehead", "nose"] },
    pores: { score: 61, note: "코와 볼 안쪽 모공이 도드라져요.", zones: ["nose", "leftCheek"] },
    texture: { score: 66, note: "볼 결이 살짝 거칠고 각질이 들떠 보여요.", zones: ["leftCheek", "rightCheek"] },
    wrinkles: { score: 84, note: "눈가 잔주름 외엔 주름이 거의 없어요.", zones: ["eyes"] },
    elasticity: { score: 82, note: "턱선과 볼 윤곽이 탄탄해요.", zones: [] },
    pigmentation: { score: 70, note: "트러블 자국이 옅게 남아 있어요.", zones: ["leftCheek", "chin"] },
    redness: { score: 74, note: "턱 트러블 주변에만 붉은기가 있어요.", zones: ["chin"] },
    acne: { score: 64, note: "턱 라인에 염증성 트러블 2~3개.", zones: ["chin"] },
    darkCircles: { score: 76, note: "눈 밑이 옅게 어두워요.", zones: ["eyes"] },
    sensitivity: { score: 78, note: "전반적으로 진정된 상태예요.", zones: [] },
  },
  routine: {
    morning: [
      step("세안", "noraxis-first", "화장솜에 적셔 T존부터 부드럽게 닦아요."),
      step("산도 정돈", "noraxis-second", "손바닥으로 두드려 흡수시켜요."),
      step("진정", "ph-derma-gel", "턱 트러블 부위에 얇게 덧발라요."),
      step("자외선 차단", "cypress-sun", "외출 30분 전, 2~3시간마다 덧발라요."),
    ],
    evening: [
      step("1차 세안", "noraxis-first", "선크림과 노폐물을 먼저 닦아내요."),
      step("효소 세안", "noraxis-polvo", "주 2회만, 코와 턱 위주로 써요."),
      step("산도 정돈", "noraxis-second", "세안 직후 바로 발라요."),
      step("수분 집중", "balsam-personal-kit", "볼 쪽 건조 부위에 넉넉히 발라요."),
    ],
  },
  goodIngredients: ["히알루론산", "센텔라", "판테놀", "베타인"],
  avoidIngredients: ["고농도 알코올", "강한 스크럽"],
  lifestyle: ["하루 물 1.5L 이상 마시기", "베개 커버 주 1회 교체", "턱 괴는 습관 줄이기"],
  seeDoctor: "턱 트러블이 4주 이상 계속되거나 붓고 아프면 피부과 진료를 받아 보세요.",
  recommendations: [
    { productId: "noraxis-polvo", when: "저녁", reason: "트러블 자국과 모공 속 각질을 주 2회 효소 세안으로 정리해 줘요.", product: P["noraxis-polvo"] },
    { productId: "balsam-personal-kit", when: "저녁", reason: "볼 쪽 속건조를 채워 수분 점수를 끌어올리는 데 좋아요.", product: P["balsam-personal-kit"] },
    { productId: "ph-derma-gel", when: "아침·저녁", reason: "턱 트러블 부위의 열감을 가라앉히는 가벼운 진정 단계예요.", product: P["ph-derma-gel"] },
  ],
};
