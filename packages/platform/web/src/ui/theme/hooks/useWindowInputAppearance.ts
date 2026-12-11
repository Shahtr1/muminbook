import { useContext } from 'react';
import { WindowAppearanceContext } from '../WindowAppearanceContext';

export function useWindowInputAppearance() {
  return useContext(WindowAppearanceContext)?.input;
}
