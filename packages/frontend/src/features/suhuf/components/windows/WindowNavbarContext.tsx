import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { createContext, useContext, useState } from 'react';

const WindowNavbarContext = createContext<
  | {
      navbarChildren: ReactNode;
      setNavbarChildren: Dispatch<SetStateAction<ReactNode>>;
    }
  | undefined
>(undefined);

export const useWindowNavbar = () => useContext(WindowNavbarContext)!;

export const WindowNavbarProvider = ({ children }: { children: ReactNode }) => {
  const [navbarChildren, setNavbarChildren] = useState<ReactNode>(null);

  return (
    <WindowNavbarContext.Provider value={{ navbarChildren, setNavbarChildren }}>
      {children}
    </WindowNavbarContext.Provider>
  );
};
