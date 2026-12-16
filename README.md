# SnowBuilder

웹 기반 3D 눈사람 만들기 게임 **SnowBuilder** 프로젝트 뼈대입니다.

## 기술 스택
- **Frontend**: Vite + React + TypeScript
- **3D**: `three` + `@react-three/fiber` + `@react-three/drei`
- **상태관리**: `zustand`
- **입력/반응형**: PC(마우스) 및 모바일(터치) 동시 지원

## 폴더 구조
```text
src/
├── types.ts                # 핵심 도메인 타입 (Snowball, Decoration, InventoryItem, ScreenState 등)
├── App.tsx                 # screen 상태 기반 화면 전환 루트
├── game3d/                 # 3D 씬, 눈덩이 스냅/배치 규칙, 조명(시간대) 로직
│   └── SnowBuilderScene.tsx
├── store/                  # Zustand 전역 상태 관리
│   └── useGameStore.ts     # inventory, placedObjects, selection, timeOfDay, screen
├── ui/                     # React UI 화면 및 HUD (Placeholder)
│   ├── MainMenuScreen.tsx
│   ├── BuildScreen.tsx
│   ├── MinigameSelectScreen.tsx
│   └── MinigameScreen.tsx
├── minigames/              # 미니게임 레지스트리 및 각 미니게임 모듈
│   └── registry.ts
├── data/                   # 장식 카탈로그 및 등급(common/rare/legendary) 데이터
│   └── decorations.ts
└── utils/                  # 반응형/터치 및 수치 보정 유틸리티
    └── responsive.ts
```

## 핵심 상태 구조 (`useGameStore`)
- `inventory`: 눈덩이(`size`별 스택) 및 장식(`typeId + rarity`별 스택)
- `placedObjects`: 3D 공간에 배치된 `Snowball`과 `Decoration` 목록
- `selection`: 현재 선택된 인벤토리 아이템 또는 배치된 오브젝트
- `timeOfDay`: `morning` | `afternoon` | `sunset` | `night`
- `screen`: `main-menu` | `build` | `minigame-select` | `minigame`

## 실행 방법
```bash
npm install
npm run dev
```

## 오디오 파일 교체 가이드 (`public/audio/`)
현재 `src/utils/audio.ts`는 Web Audio API 기반의 placeholder 비프음으로 동작합니다. 실제 사운드 파일로 교체하려면 아래 경로에 `.mp3` 또는 `.ogg` 파일을 추가하세요.
- `public/audio/bgm-winter.mp3` (배경 음악)
- `public/audio/sfx-place-success.mp3` (배치 성공)
- `public/audio/sfx-place-fail.mp3` (배치 실패)
- `public/audio/sfx-remove.mp3` (오브젝트 제거)
- `public/audio/sfx-judge.mp3` (미니게임 판정)
- `public/audio/sfx-reward.mp3` (보상 획득)
- `public/audio/sfx-shutter.mp3` (사진 촬영 셔터)
