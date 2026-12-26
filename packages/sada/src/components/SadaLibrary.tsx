import type { ReactNode } from 'react';
import type { SadaWorkspaceConfig } from '../sadaWorkspace';

export function SadaLibrary({
  children,
  hasItems,
  category,
}: {
  children: ReactNode;
  hasItems: boolean;
  category?: SadaWorkspaceConfig['category'];
}) {
  return (
    <div
      className="sada-library"
      data-browse-category={category}
      data-populated={hasItems || undefined}
    >
      {children}
    </div>
  );
}
