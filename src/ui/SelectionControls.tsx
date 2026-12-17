import { evaluateDecorationPlacement } from '../game3d/rules';
import { useGameStore } from '../store/useGameStore';
import type { Decoration } from '../types';
import { clampDecorationScale, isTouchDevice } from '../utils/responsive';
import { Button } from './components/Button';
import { PixelIcon } from './icons/PixelIcon';

const STEP_RAD = (15 * Math.PI) / 180;

export function SelectionControls() {
  const selection = useGameStore((s) => s.selection);
  const placedObjects = useGameStore((s) => s.placedObjects);
  const removalPreviewActive = useGameStore((s) => s.removalPreviewActive);
  const updateDecorationTransform = useGameStore((s) => s.updateDecorationTransform);
  const setSelection = useGameStore((s) => s.setSelection);
  const setRemovalPreviewActive = useGameStore((s) => s.setRemovalPreviewActive);
  const removePlacedObject = useGameStore((s) => s.removePlacedObject);

  if (selection.kind !== 'placed') {
    return null;
  }

  const allDecorations = placedObjects
    .filter((o): o is { kind: 'decoration'; data: Decoration } => o.kind === 'decoration')
    .map((o) => o.data);

  const selectedDeco =
    selection.objectKind === 'decoration'
      ? allDecorations.find((d) => d.id === selection.objectId)
      : undefined;

  const tryApplyTransform = (nextRotation: [number, number, number], nextScale: number) => {
    if (!selectedDeco) return;
    const clampedScale = clampDecorationScale(nextScale);
    const check = evaluateDecorationPlacement(
      { id: selectedDeco.id, typeId: selectedDeco.typeId, scale: clampedScale },
      selectedDeco.position,
      selectedDeco.parentSnowballId,
      allDecorations,
    );
    if (!check.valid) return;
    updateDecorationTransform(selectedDeco.id, nextRotation, clampedScale);
  };

  const rotateAxis = (axis: 0 | 1 | 2, deltaRad: number) => {
    if (!selectedDeco) return;
    const next: [number, number, number] = [...selectedDeco.rotation] as [
      number,
      number,
      number,
    ];
    next[axis] += deltaRad;
    tryApplyTransform(next, selectedDeco.scale);
  };

  const handleCancelClick = () => {
    if (isTouchDevice() && !removalPreviewActive) {
      setRemovalPreviewActive(true);
      return;
    }
    removePlacedObject(selection.objectId);
  };

  return (
    <div
      className="px-frame"
      style={{
        position: 'absolute',
        top: 56,
        right: 12,
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        zIndex: 10,
        minWidth: 200,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 13 }}>
          {selection.objectKind === 'snowball' ? '눈덩이 선택됨' : '장식 조절'}
        </strong>
        <Button
          variant="icon"
          size="sm"
          onClick={() => setSelection({ kind: 'none' })}
          aria-label="닫기"
        >
          <PixelIcon name="close" size={16} />
        </Button>
      </div>

      {selectedDeco && (
        <>
          <div style={{ display: 'flex', gap: 4 }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => rotateAxis(0, STEP_RAD)}
              style={{ flex: 1, fontSize: 11 }}
            >
              X축 돌리기
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => rotateAxis(1, STEP_RAD)}
              style={{ flex: 1, fontSize: 11 }}
            >
              Y축 돌리기
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => rotateAxis(2, STEP_RAD)}
              style={{ flex: 1, fontSize: 11 }}
            >
              Z축 돌리기
            </Button>
          </div>

          <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span>크기: {Math.round(selectedDeco.scale * 100)}%</span>
            <input
              type="range"
              min={30}
              max={300}
              step={5}
              value={Math.round(selectedDeco.scale * 100)}
              onChange={(e) => {
                const nextScale = Number(e.target.value) / 100;
                tryApplyTransform(selectedDeco.rotation, nextScale);
              }}
            />
          </label>
        </>
      )}

      <Button
        variant="secondary"
        size="sm"
        onMouseEnter={() => setRemovalPreviewActive(true)}
        onMouseLeave={() => setRemovalPreviewActive(false)}
        onClick={handleCancelClick}
        style={{
          background: removalPreviewActive ? '#ef4444' : '#fee2e2',
          color: removalPreviewActive ? '#ffffff' : '#b91c1c',
        }}
      >
        <PixelIcon name="trash" size={16} />
        <span>제거</span>
      </Button>
    </div>
  );
}
