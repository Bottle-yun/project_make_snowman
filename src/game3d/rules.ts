import * as THREE from 'three';
import { getDecorationMeta } from '../data/decorations';
import type { Decoration, PlacedObject, Snowball, Vector3Tuple } from '../types';

export const GROUND_Y = 0;
export const DECORATION_COLLISION_TOLERANCE = 0.025; // 2.5cm 살짝 스치는 접촉 허용
export const STACK_MAX_OFFSET_RATIO = 0.5; // 아래 반지름의 50% 이내 수평 오프셋만 허용
export const STACK_CENTER_SNAP_RATIO = 0.15; // 아래 반지름의 15% 이내면 정가운데 스냅
const EPSILON = 1e-4;

/**
 * 눈덩이 지름(size, m)으로부터 반지름을 계산한다.
 */
export function getSnowballRadius(size: number): number {
  return size / 2;
}

/**
 * 눈덩이가 지면(y = 0)에 닿거나 떨어졌을 때 지면에 스냅한다.
 * 구의 중심 y = 반지름, parentId = null 로 고정한다.
 */
export function snapSnowballToGround(
  position: Vector3Tuple,
  size: number,
): { position: Vector3Tuple; parentId: null } {
  const radius = getSnowballRadius(size);
  const [x, , z] = position;
  return {
    position: [x, GROUND_Y + radius, z],
    parentId: null,
  };
}

/**
 * 지면 위에 새 눈덩이를 생성한다.
 */
export function createGroundSnowball(
  id: string,
  size: number,
  x = 0,
  z = 0,
): Snowball {
  const snapped = snapSnowballToGround([x, 0, z], size);
  return {
    id,
    size,
    position: snapped.position,
    parentId: snapped.parentId,
  };
}

/**
 * 겹침(파묻힘 깊이) 계산:
 * 기획서 원문: "기존 눈덩이 영역의 절반(50%) 이상은 겹칠 수 없다"
 * - 이전 수평 투영 원 면적 비율 방식은 같은 크기 눈덩이를 정가운데에 올릴 때
 *   비율이 100%가 되어 적층이 불가능한 버그가 있었으므로 폐기함.
 * - 새 해석: 위 눈덩이가 아래 눈덩이 속으로 파묻히는 깊이 = (rParent + rChild) - dist3D
 *   허용 조건: 파묻힘 깊이 < rParent * 0.5
 */
export function getEmbedDepth(
  posA: Vector3Tuple,
  sizeA: number,
  posB: Vector3Tuple,
  sizeB: number,
): number {
  const rSum = getSnowballRadius(sizeA) + getSnowballRadius(sizeB);
  const dist = Math.hypot(
    posA[0] - posB[0],
    posA[1] - posB[1],
    posA[2] - posB[2],
  );
  return rSum - dist;
}

/**
 * 두 3D 구가 서로 관통하는지 검사한다.
 */
export function isPenetrating(
  posA: Vector3Tuple,
  sizeA: number,
  posB: Vector3Tuple,
  sizeB: number,
): boolean {
  const rSum = getSnowballRadius(sizeA) + getSnowballRadius(sizeB);
  const dist = Math.hypot(
    posA[0] - posB[0],
    posA[1] - posB[1],
    posA[2] - posB[2],
  );
  return dist < rSum - EPSILON;
}

export interface PlacementResult {
  valid: boolean;
  position: Vector3Tuple;
  parentId: string | null;
  reason?: 'too-large' | 'overlap-exceeded' | 'too-far-edge' | 'penetration';
}

/**
 * 눈덩이 배치/적층 가능 여부를 판정하고 스냅 좌표를 반환한다.
 *
 * 규칙:
 * 1. 눈덩이 위에는 자신과 같거나 작은 크기(<=)의 눈덩이만 올릴 수 있다.
 * 2. 아래 눈덩이 수평 투영 면적 대비 겹침 비율이 50% 미만(< 0.5)이어야 한다.
 * 3. 다른 눈덩이들과 서로 관통할 수 없다.
 */
export function evaluateSnowballPlacement(
  movingSnowball: Snowball,
  targetXZ: [number, number],
  allSnowballs: Snowball[],
  targetParentId: string | null,
): PlacementResult {
  const [tx, tz] = targetXZ;
  const others = allSnowballs.filter((s) => s.id !== movingSnowball.id);

  if (targetParentId === null) {
    const snapped = snapSnowballToGround([tx, 0, tz], movingSnowball.size);
    const r = getSnowballRadius(movingSnowball.size);
    const outOfBounds = Math.hypot(tx, tz) > 6.5 - r;
    const hasPenetration = others.some((other) =>
      isPenetrating(snapped.position, movingSnowball.size, other.position, other.size),
    );
    return {
      valid: !outOfBounds && !hasPenetration,
      position: snapped.position,
      parentId: null,
      reason: outOfBounds ? 'too-far-edge' : hasPenetration ? 'penetration' : undefined,
    };
  }

  const parent = others.find((s) => s.id === targetParentId);
  if (!parent) {
    const snapped = snapSnowballToGround([tx, 0, tz], movingSnowball.size);
    return { valid: true, position: snapped.position, parentId: null };
  }

  // 규칙 1: 자신과 같거나 작은 크기만 적층 가능
  if (movingSnowball.size > parent.size + EPSILON) {
    const rParent = getSnowballRadius(parent.size);
    const rChild = getSnowballRadius(movingSnowball.size);
    return {
      valid: false,
      position: [tx, parent.position[1] + rParent + rChild, tz],
      parentId: parent.id,
      reason: 'too-large',
    };
  }

  // 규칙 2 & 안정성 조건: 수평 오프셋 <= 아래 반지름 * 0.5, 정가운데 15% 이내 스냅
  const rParent = getSnowballRadius(parent.size);
  const rChild = getSnowballRadius(movingSnowball.size);
  let snapX = tx;
  let snapZ = tz;
  const dHorizRaw = Math.hypot(tx - parent.position[0], tz - parent.position[2]);
  if (dHorizRaw <= rParent * STACK_CENTER_SNAP_RATIO) {
    snapX = parent.position[0];
    snapZ = parent.position[2];
  }
  const dHoriz = Math.hypot(snapX - parent.position[0], snapZ - parent.position[2]);

  // 부모 표면에 자연스럽게 안착하는 y 계산 (살짝 겹쳐 눈사람처럼 이어지게 함)
  const sumR = rParent + rChild;
  const clampedHoriz = Math.min(dHoriz, sumR);
  const dy = Math.sqrt(Math.max(0, sumR * sumR - clampedHoriz * clampedHoriz));
  const sink = Math.min(rParent, rChild) * 0.08;
  const candidatePos: Vector3Tuple = [snapX, parent.position[1] + Math.max(0, dy - sink), snapZ];

  const maxHorizForAngle = sumR * Math.sin((75 * Math.PI) / 180);
  if (dHoriz > maxHorizForAngle + EPSILON) {
    return {
      valid: false,
      position: candidatePos,
      parentId: parent.id,
      reason: 'too-far-edge',
    };
  }

  const embedDepth = getEmbedDepth(candidatePos, movingSnowball.size, parent.position, parent.size);
  if (embedDepth >= rParent * 0.5) {
    return {
      valid: false,
      position: candidatePos,
      parentId: parent.id,
      reason: 'overlap-exceeded',
    };
  }

  // 규칙 3: 다른 눈덩이들과 관통 금지 (부모 제외)
  const hasPenetration = others
    .filter((o) => o.id !== parent.id)
    .some((other) =>
      isPenetrating(candidatePos, movingSnowball.size, other.position, other.size),
    );

  return {
    valid: !hasPenetration,
    position: candidatePos,
    parentId: parent.id,
    reason: hasPenetration ? 'penetration' : undefined,
  };
}

/**
 * 장식의 유효 바운딩 반지름 계산 (baseRadius * scale)
 */
export function getDecorationBoundingRadius(typeId: string, scale: number): number {
  const baseRadius = getDecorationMeta(typeId)?.baseRadius ?? 0.1;
  return baseRadius * scale;
}

/**
 * 두 장식 간 바운딩 스피어 충돌 검사 (장식끼리는 겹칠 수 없음)
 */
export function isDecorationColliding(
  posA: Vector3Tuple,
  typeIdA: string,
  scaleA: number,
  posB: Vector3Tuple,
  typeIdB: string,
  scaleB: number,
): boolean {
  const rA = getDecorationBoundingRadius(typeIdA, scaleA);
  const rB = getDecorationBoundingRadius(typeIdB, scaleB);
  const dist = Math.hypot(
    posA[0] - posB[0],
    posA[1] - posB[1],
    posA[2] - posB[2],
  );
  const minAllowed = Math.max(0.015, rA + rB - DECORATION_COLLISION_TOLERANCE);
  return dist < minAllowed - EPSILON;
}

export interface DecorationPlacementResult {
  valid: boolean;
  position: Vector3Tuple;
  parentSnowballId: string | null;
  reason?: 'no-snowball' | 'decoration-collision';
}

/**
 * 장식 배치 가능 여부 판정
 * - 눈덩이 표면에만 배치 가능 (허공/지면 불가)
 * - 다른 장식과 겹칠 수 없음
 */
export function evaluateDecorationPlacement(
  movingDeco: Pick<Decoration, 'id' | 'typeId' | 'scale'>,
  targetPosition: Vector3Tuple,
  targetParentSnowballId: string | null,
  allDecorations: Decoration[],
): DecorationPlacementResult {
  if (!targetParentSnowballId) {
    return {
      valid: false,
      position: targetPosition,
      parentSnowballId: null,
      reason: 'no-snowball',
    };
  }

  const others = allDecorations.filter((d) => d.id !== movingDeco.id);
  const hasCollision = others.some((other) =>
    isDecorationColliding(
      targetPosition,
      movingDeco.typeId,
      movingDeco.scale,
      other.position,
      other.typeId,
      other.scale,
    ),
  );

  return {
    valid: !hasCollision,
    position: targetPosition,
    parentSnowballId: targetParentSnowballId,
    reason: hasCollision ? 'decoration-collision' : undefined,
  };
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * 눈덩이 표면 법선 방향으로 장식의 로컬 +Y축을 정렬하는 오일러 회전([x, y, z])을 계산한다.
 */
export function computeSurfaceAlignmentRotation(
  normal: Vector3Tuple,
): Vector3Tuple {
  const n = new THREE.Vector3(normal[0], normal[1], normal[2]).normalize();
  if (Math.abs(n.y) > 0.999) {
    const q = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, n);
    const euler = new THREE.Euler().setFromQuaternion(q);
    return [euler.x, euler.y, euler.z];
  }

  // 로컬 +Y축을 법선(n)에 맞추되, 로컬 +X축이 항상 수평(y=0)을 유지하도록 기저를 구성한다.
  const right = new THREE.Vector3().crossVectors(UP_AXIS, n).normalize();
  const forward = new THREE.Vector3().crossVectors(right, n).normalize();
  const m = new THREE.Matrix4().makeBasis(right, n, forward);
  const euler = new THREE.Euler().setFromRotationMatrix(m);
  return [euler.x, euler.y, euler.z];
}

export interface RemovalSet {
  snowballIds: string[];
  decorationIds: string[];
}

/**
 * 배치된 오브젝트 제거 시 함께 제거될 대상(연쇄 제거 포함)을 계산한다.
 * - 장식: 해당 장식만 제거
 * - 눈덩이: 해당 눈덩이 + 위에 쌓인 모든 눈덩이(재귀) + 그 눈덩이들에 붙은 모든 장식
 */
export function getRemovalSet(
  objectId: string,
  placedObjects: PlacedObject[],
): RemovalSet {
  const target = placedObjects.find((o) => o.data.id === objectId);
  if (!target) {
    return { snowballIds: [], decorationIds: [] };
  }

  if (target.kind === 'decoration') {
    return { snowballIds: [], decorationIds: [objectId] };
  }

  const snowballs = placedObjects
    .filter((o): o is { kind: 'snowball'; data: Snowball } => o.kind === 'snowball')
    .map((o) => o.data);

  const decorations = placedObjects
    .filter((o): o is { kind: 'decoration'; data: Decoration } => o.kind === 'decoration')
    .map((o) => o.data);

  const snowballSet = new Set<string>([objectId]);
  const queue = [objectId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    for (const sb of snowballs) {
      if (sb.parentId === currentId && !snowballSet.has(sb.id)) {
        snowballSet.add(sb.id);
        queue.push(sb.id);
      }
    }
  }

  const decorationIds = decorations
    .filter((d) => snowballSet.has(d.parentSnowballId))
    .map((d) => d.id);

  return {
    snowballIds: Array.from(snowballSet),
    decorationIds,
  };
}

