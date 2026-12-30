import {
  BaseEdge,
  getSmoothStepPath,
  getStraightPath,
  Position,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';

export type FamilyTreeLine = Edge<
  { branchY?: number; branchX?: number },
  'lineage'
>;

export function FamilyTreeEdge({
  id,
  data,
  style,
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
}: EdgeProps<FamilyTreeLine>) {
  const vertical =
    (sourcePosition === Position.Bottom && targetPosition === Position.Top) ||
    (sourcePosition === Position.Top && targetPosition === Position.Bottom);
  const horizontal =
    (sourcePosition === Position.Right && targetPosition === Position.Left) ||
    (sourcePosition === Position.Left && targetPosition === Position.Right);
  const ends = { sourceX, sourceY, targetX, targetY };
  // Handle bounds can differ by a fraction of a pixel at different zoom levels.
  const alignedVertically = vertical && Math.abs(sourceX - targetX) < 1;
  const alignedHorizontally = horizontal && Math.abs(sourceY - targetY) < 1;
  if (alignedVertically || alignedHorizontally) {
    if (alignedVertically)
      ends.sourceX = ends.targetX = (sourceX + targetX) / 2;
    if (alignedHorizontally)
      ends.sourceY = ends.targetY = (sourceY + targetY) / 2;
    const [path] = getStraightPath(ends);
    return <BaseEdge id={id} path={path} style={style} />;
  }

  const rail = data?.branchY;
  const sideRail = data?.branchX;
  // A dragged node can move across a shared branch. Use the usual elbow outside its range.
  const centerY =
    rail !== undefined &&
    rail > Math.min(sourceY, targetY) &&
    rail < Math.max(sourceY, targetY)
      ? rail
      : undefined;
  const [path] = getSmoothStepPath({
    ...ends,
    sourcePosition,
    targetPosition,
    centerY,
    centerX:
      sideRail !== undefined &&
      sideRail > Math.min(sourceX, targetX) &&
      sideRail < Math.max(sourceX, targetX)
        ? sideRail
        : undefined,
    offset: 8,
    borderRadius: 12,
  });
  return <BaseEdge id={id} path={path} style={style} />;
}
