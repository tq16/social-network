// Thin hover zone pinned to the far-left edge. Entering it opens the sidebar.
export function SidebarTrigger({ onOpen }) {
  return (
    <div className="sidebar-trigger" onMouseEnter={onOpen} aria-hidden="true">
      <span className="sidebar-trigger-handle" />
    </div>
  );
}
