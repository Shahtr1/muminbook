import { Handle, Position } from '@xyflow/react';
import type { ReactNode } from 'react';
import type { FamilyTreeHandle, FamilyTreeMember } from '../types';

export const CommonTextNode = ({
  data,
  onCard = false,
}: {
  data: Pick<FamilyTreeMember, 'biblicalName' | 'islamicName' | 'arabicName'>;
  onCard?: boolean;
}) => {
  return (
    <div className="family-tree-node-label" data-on-card={onCard || undefined}>
      {data.biblicalName && data.biblicalName !== data.islamicName && (
        <p>{data.biblicalName}</p>
      )}
      <p className="family-tree-islamic-name">{data.islamicName}</p>
      {data.arabicName && (
        <p lang="ar" dir="rtl">
          {data.arabicName}
        </p>
      )}
    </div>
  );
};

const handlePositions = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};

export function TreeNode({
  children,
  handles,
}: {
  children: ReactNode;
  handles: FamilyTreeHandle[];
}) {
  return (
    <>
      {children}
      {handles.map(({ id, type }) => (
        <Handle
          key={type + id}
          id={id}
          type={type}
          position={handlePositions[id]}
          isConnectable={false}
          isConnectableStart={false}
          isConnectableEnd={false}
          style={{
            background: 'transparent',
            border: 'none',
            width: 0,
            height: 0,
          }}
        />
      ))}
    </>
  );
}
