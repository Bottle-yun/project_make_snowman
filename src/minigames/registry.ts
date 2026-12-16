import type { MinigameId } from '../types';

export interface MinigameMeta {
  id: MinigameId;
  title: string;
  description: string;
  controls: string;
  keycaps: string[];
  mobileControl: string;
  rules: string;
  difficulty: string;
  duration: string;
  rewardSummary: string;
  rewardPool: 'snowball' | 'carrot' | 'catch';
}

export const MINIGAMES: MinigameMeta[] = [
  {
    id: 'snowball-roll',
    title: '눈 굴리기',
    description: '눈밭에서 눈덩이를 굴려 원하는 크기로 키우는 미니게임입니다.',
    controls: 'WASD 또는 방향키로 눈덩이를 굴립니다.',
    keycaps: ['W', 'A', 'S', 'D'],
    mobileControl: '화면 가상 조이스틱 드래그',
    rules: '눈덩이를 굴려 10cm ~ 100cm 크기로 만들고 종료하면 인벤토리에 추가됩니다.',
    difficulty: '쉬움',
    duration: '자유',
    rewardSummary: '크기별 눈덩이',
    rewardPool: 'snowball',
  },
  {
    id: 'carrot-pull',
    title: '당근 뽑기',
    description: '눈 속에 묻힌 다양한 당근 코 장식을 뽑는 미니게임입니다.',
    controls: '타이밍에 맞춰 스페이스바를 누릅니다.',
    keycaps: ['Space'],
    mobileControl: '화면 탭',
    rules: '총 5회 시행하며 중앙에 가까울수록 높은 점수와 희귀/전설 확률을 얻습니다.',
    difficulty: '보통',
    duration: '약 20초',
    rewardSummary: '당근 코 장식 3종',
    rewardPool: 'carrot',
  },
  {
    id: 'forest-catch',
    title: '겨울 숲 장식 캐치',
    description: '겨울 숲에서 떨어지는 다양한 눈사람 장식을 받아내는 미니게임입니다.',
    controls: 'A/D 또는 좌우 방향키로 바구니를 움직입니다.',
    keycaps: ['A', 'D', '←', '→'],
    mobileControl: '좌우 터치 드래그',
    rules: '30초 동안 장식을 받아 콤보를 쌓고, 고드름(🧊)을 피하세요.',
    difficulty: '도전',
    duration: '30초',
    rewardSummary: '숲 장식 6종',
    rewardPool: 'catch',
  },
];
