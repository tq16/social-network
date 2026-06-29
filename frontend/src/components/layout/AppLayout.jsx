import { useState } from "react";

import { FloatingActionButton } from "../common/FloatingActionButton";
import { Sidebar } from "./Sidebar";
import { SidebarTrigger } from "./SidebarTrigger";

export function AppLayout({
  currentUser,
  path,
  unreadNotifications,
  loading,
  onNavigate,
  onLogout,
  onCreateGroup,
  onCreatePost,
  onCreateEvent,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
      <SidebarTrigger onOpen={() => setSidebarOpen(true)} />
      <Sidebar
        currentUser={currentUser}
        path={path}
        unreadNotifications={unreadNotifications}
        loading={loading}
        open={sidebarOpen}
        onNavigate={(nextPath) => {
          onNavigate(nextPath);
          setSidebarOpen(false);
        }}
        onLogout={onLogout}
        onMouseEnter={() => setSidebarOpen(true)}
        onMouseLeave={() => setSidebarOpen(false)}
      />
      {children}
      <FloatingActionButton
        loading={loading}
        onCreateGroup={onCreateGroup}
        onCreatePost={onCreatePost}
        onCreateEvent={onCreateEvent}
      />
    </>
  );
}
