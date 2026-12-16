# SnowBuilder 프로젝트 구현 요약

웹 기반 3D 눈사람 만들기 게임 **SnowBuilder**의 전체 구현 내역입니다.

## 1. 기술 스택
- **Frontend**: Vite + React + TypeScript
- **3D**: `three` + `@react-three/fiber` + `@react-three/drei`
- **상태관리**: `zustand` (`localStorage` 자동 저장/복원)
- **테스트**: `vitest`

---

## 2. 폴더 구조
```text
src/
├── types.ts                        # 도메인 타입 (Snowball, Decoration, InventoryItem, ScreenState 등)
├── App.tsx                         # screen 상태 기반 화면 전환
├── data/
│   ├── decorations.ts              # 장식 카탈로그, 등급(common/rare/legendary), 풀, 반지름
│   └── timeOfDay.ts                # 아침/낮/노을/밤 조명·하늘·안개 프리셋
├── game3d/
│   ├── rules.ts                    # 바닥 스냅, 적층/겹침(50% 미만)/관통/장식 충돌/연쇄 제거 순수 함수
│   ├── rules.test.ts               # 규칙 단위 테스트 (10개)
│   ├── SnowBuilderScene.tsx        # 3D 빌드 씬, 레이캐스트 드래그, 시간대 아치형 광원, 원형 배경, 캡처
│   └── DecorationMesh.tsx          # 기본 도형 조합 장식 3D 모델
├── store/
│   └── useGameStore.ts             # 인벤토리, 배치 오브젝트, 선택, 시간대, 튜토리얼, localStorage 저장
├── minigames/
│   ├── registry.ts                 # 미니게임 3종 메타데이터
│   ├── reward.ts                   # 점수 연동 등급 확률 및 풀 기반 보상 생성
│   ├── reward.test.ts              # 보상 확률/풀 단위 테스트 (4개)
│   ├── SnowballRollGame.tsx        # ① 눈 굴리기 (WASD/조이스틱, 0.10~2.00m, 트레일)
│   ├── CarrotPullGame.tsx          # ② 당근 뽑기 (스페이스/탭 타이밍, 5회 시행)
│   └── ForestCatchGame.tsx         # ③ 겨울 숲 장식 캐치 (30초, 콤보, 고드름 스턴)
├── ui/
│   ├── MainMenuScreen.tsx          # 메인 메뉴 (빌드 모드, 미니게임, 튜토리얼 다시 보기)
│   ├── BuildScreen.tsx             # 빌드 모드 HUD (시간대 슬라이더, 1x/2x 촬영, 인벤토리, 선택 조절)
│   ├── InventoryPanel.tsx          # 접이식 인벤토리 (스택, 클릭/드래그 꺼내기)
│   ├── InventoryItem3DPreview.tsx  # 인벤토리 슬롯 3D 모델링 미리보기
│   ├── SelectionControls.tsx       # 장식 회전(±15°, 길게 누르기), 크기(30~170%), 취소(제거)
│   ├── PhotoPreviewModal.tsx       # 사진 미리보기, PNG 저장, Web Share API 공유
│   ├── TutorialOverlay.tsx         # 최초 접속 4단계 코치마크 튜토리얼
│   ├── MinigameSelectScreen.tsx    # 미니게임 선택 카드 & 상세 모달 (흰 바탕 검은 실루엣)
│   ├── MinigameScreen.tsx          # 미니게임 실행 래퍼
│   └── MinigameResultView.tsx      # 공통 결과 화면 (등급 연출, 인벤토리 추가)
└── utils/
    ├── audio.ts                    # 효과음/BGM 매니저 (Web Audio placeholder)
    └── responsive.ts               # 터치 기기 판별 및 수치 보정
```

---

## 3. 주요 구현 기능
1. **3D 눈사람 빌드 모드**
   - 마우스/터치(`OrbitControls`) 회전·줌·패닝, 지면 아래 이동 제한
   - 눈덩이/장식 레이캐스트 드래그, 배치 가능(초록)/불가(빨강) 실시간 글로우 피드백
   - 배치 불가 시 0.2초 원위치 복귀 또는 인벤토리 복원
   - 마우스 우클릭 또는 취소 버튼으로 인벤토리 즉시 복귀 (눈덩이 제거 시 위 눈덩이·장식 연쇄 제거)
2. **배치 및 겹침 규칙 (`src/game3d/rules.ts`)**
   - 눈덩이 위에는 같거나 작은 크기(`<=`)만 적층 가능, 수평 투영 겹침 50% 미만
   - 적층 시 자연스러운 안착을 위해 살짝 겹침(`0.08 * minR`), 장식은 눈덩이 표면에 `1.5cm` 삽입
   - 장식끼리는 바운딩 스피어 충돌 검사로 겹침 금지
3. **인벤토리 & 3D 미리보기**
   - 눈덩이(`size`별), 장식(`typeId + rarity`별) 스택
   - 하단 접이식 패널(`▼ / ▲`) 및 각 슬롯 3D 모델링 미리보기
4. **시간대 & 원형 겨울 배경**
   - 스크롤바(슬라이더)로 아침~밤 연속 조절, 눈사람 머리 위 아치형 광원 이동
   - 밤 시간대 달빛, 별(`Stars`), 눈 내리는 파티클
   - 눈사람 중심 원형 범위의 눈 덮인 언덕, 소나무, 바위 배치
5. **사진 저장 & 튜토리얼 & 미니게임 3종**
   - 하이라이트 숨김 후 `1x`/`2x` PNG 캡처, 셔터 플래시, `snowbuilder_YYYYMMDD_HHmmss.png` 저장
   - `localStorage` 기반 최초 1회 4단계 코치마크 튜토리얼 및 상태 자동 저장
   - 눈 굴리기 / 당근 뽑기 / 겨울 숲 장식 캐치 3종 미니게임 및 점수 연동 보상

---

## 4. 테스트 및 실행
```bash
npm install
npm test        # Vitest 단위 테스트 (14개 통과)
npm run build   # TypeScript + Vite 프로덕션 빌드
npm run dev     # 개발 서버 실행
```

---

## 5. 디자인 시스템 및 최종 폴리싱
- **디자인 시스템 (`src/ui/theme.css`, `src/ui/components/`)**: 밤하늘 그라데이션, 반투명 유리 카드, `Pretendard` + `Jua` 웹폰트, `lucide-react` 아이콘, 공통 `Button`/`Card`/`Modal`/`Badge`/`Slider`, 화면 전환 페이드 트랜지션(`sb-screen-enter`)
- **3D 비주얼 & 모바일 최적화**: `#f4f8ff` 눈 재질 + 프로시저럴 범프 텍스처, `ContactShadows`, `Environment`, `ACESFilmicToneMapping`, 데스크톱 전용 `Bloom`/`Vignette` 후처리, 모바일 DPR(`[1, 1.5]`) 및 그림자 맵(`512`) 자동 조절
- **미니게임 & 결과 화면**: 3D 텃밭 당근 뽑기, 원근 겨울 숲 장식 캐치, 60×60m 눈 굴리기(리본 트레일·구역·장애물), 모달형 결과 화면(점수 카운트업·별점·3D 보상 카드)

---

## 6. 3D 픽셀 그래픽 파이프라인 (`src/render/pixel/`)
- **`usePixelSettings.ts`**: `enabled`, `mode` (`render-target` / `postprocess`), `pixelSize` (2~8, 모바일 기본 5 / 데스크톱 4), `ditherStrength`, `toonSteps` (2~5), `outline` 상태 및 `localStorage` 저장
- **`PixelRenderer.tsx`**: 저해상도 `WebGLRenderTarget` (`NearestFilter`, `depthTexture`) + 풀스크린 쿼드 셰이더(4×4 Bayer 순서 디더링, 팔레트 양자화, 1px 깊이 기반 외곽선, 지터 방지 스냅)
- **`loadPixelTexture.ts`**: 16×16 프로시저럴 픽셀 텍스처(`NearestFilter`, `SRGBColorSpace`, 1m당 16텍셀)
- **`PixelMaterial.tsx`**: `1×N` `NearestFilter` `gradientMap` 기반 `MeshToonMaterial` 래퍼
- **`palettes.ts`**: `snowy`, `dusk`, `night` 제한 팔레트 및 배치 글로우 예약 색
- **픽셀 UI**: `Galmuri11` 폰트, 직각 테두리 + 계단식 하드 그림자, 정사각형 픽셀 눈 파티클
