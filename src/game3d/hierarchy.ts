import { getRemovalSet, snapSnowballToGround } from './rules';
import type { PlacedObject, Snowball, Vector3Tuple } from '../types';

export function getWorldPosition(
  id: string,
  placedObjects: PlacedObject[],
): Vector3Tuple | null {
  const found = placedObjects.find((o) => o.data.id === id);
  return found ? found.data.position : null;
}

/**
 * 눈덩이와 그 위에 쌓인 모든 자식 눈덩이·장식을 함께 이동한다.
 */
export function moveSnowballSubtree(
  id: string,
  newPosition: Vector3Tuple,
  newParentId: string | null,
  placedObjects: PlacedObject[],
): PlacedObject[] {
  const target = placedObjects.find(
    (o): o is { kind: 'snowball'; data: Snowball } =>
      o.kind === 'snowball' && o.data.id === id,
  );
  if (!target) return placedObjects;

  const dx = newPosition[0] - target.data.position[0];
  const dy = newPosition[1] - target.data.position[1];
  const dz = newPosition[2] - target.data.position[2];

  const { snowballIds, decorationIds } = getRemovalSet(id, placedObjects);
  const moveSet = new Set([...snowballIds, ...decorationIds]);

  return placedObjects.map((obj) => {
    if (!moveSet.has(obj.data.id)) return obj;

    if (obj.kind === 'snowball') {
      return {
        kind: 'snowball',
        data: {
          ...obj.data,
          position: [
            obj.data.position[0] + dx,
            obj.data.position[1] + dy,
            obj.data.position[2] + dz,
          ],
          parentId: obj.data.id === id ? newParentId : obj.data.parentId,
        },
      };
    }

    return {
      kind: 'decoration',
      data: {
        ...obj.data,
        position: [
          obj.data.position[0] + dx,
          obj.data.position[1] + dy,
          obj.data.position[2] + dz,
        ],
      },
    };
  });
}

/**
 * 지지 검증: 부모가 사라진 고아 눈덩이는 지면으로 스냅, 고아 장식은 제거 목록으로 반환
 */
export function validateSupport(placedObjects: PlacedObject[]): {
  validObjects: PlacedObject[];
  orphanedDecorations: PlacedObject[];
} {
  const snowballIds = new Set(
    placedObjects.filter((o) => o.kind === 'snowball').map((o) => o.data.id),
  );

  const validObjects: PlacedObject[] = [];
  const orphanedDecorations: PlacedObject[] = [];

  for (const obj of placedObjects) {
    if (obj.kind === 'snowball') {
      if (obj.data.parentId && !snowballIds.has(obj.data.parentId)) {
        const snapped = snapSnowballToGround(obj.data.position, obj.data.size);
        validObjects.push({
          kind: 'snowball',
          data: { ...obj.data, position: snapped.position, parentId: null },
        });
      } else {
        validObjects.push(obj);
      }
    } else {
      if (!snowballIds.has(obj.data.parentSnowballId)) {
        orphanedDecorations.push(obj);
      } else {
        validObjects.push(obj);
      }
    }
  }

  return { validObjects, orphanedDecorations };
}
