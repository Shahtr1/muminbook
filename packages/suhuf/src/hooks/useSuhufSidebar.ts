import { sidebarMenuData } from '../components/sidebar/sidebarMenuData';
import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';

export function useSuhufSidebar() {
  const { layout, updateLayout } = useSuhufWorkspaceContext();
  const isOpen = Boolean(layout.isLeftTabOpen);
  // Older workspaces store the combined Explorer pane as their selected tab.
  const activeTab =
    sidebarMenuData.find(({ key }) => key === layout.leftTab) ??
    sidebarMenuData[0];

  function toggleTab(key: (typeof sidebarMenuData)[number]['key']) {
    updateLayout({
      leftTab: key,
      isLeftTabOpen: activeTab.key !== key || !isOpen,
    });
  }

  return { activeTab, isOpen, toggleTab };
}
