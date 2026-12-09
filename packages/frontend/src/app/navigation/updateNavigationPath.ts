let previousPathname = '/';

export const updateNavigationPath = (
  nextPathname: string,
  isWindowRoute: boolean
) => {
  if (!isWindowRoute) {
    previousPathname = nextPathname;
  }
};

export const getPreviousNonWindowPath = () => previousPathname || '/';
