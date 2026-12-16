# SnowBuilder 픽셀 UI 가이드

1. **모서리 & 블러 금지**: 모든 UI 요소는 `border-radius: 0`, `backdrop-filter: none`을 사용합니다.
2. **단위**: 테두리·그림자·간격은 `--px` (데스크톱 `3px`, 모바일 `2px`)의 정수배로 지정합니다.
3. **프레임**: `.px-frame`, `.px-frame--inset`, `.px-frame--thin` 클래스를 사용합니다.
4. **오버레이**: 모달 배경은 블러 대신 `.px-dither-overlay` (2×2 디더 체크 패턴)를 사용합니다.
5. **애니메이션**: 부드러운 `ease` 트랜지션 대신 즉시 전환 또는 `steps()` 애니메이션만 사용합니다.
6. **아이콘**: `PixelIcon` (`16×16` `shapeRendering="crispEdges"`, 정수배 크기 `16/32/48`)을 사용합니다.
