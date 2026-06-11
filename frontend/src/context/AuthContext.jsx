// Holds the logged-in user, session-ready flag and the user's own profile,
// plus the auth actions (bootstrap/login/register/logout). The rest of the
// app reads this through the useAuth() hook.
//
// Status messages and navigation stay in the route container (AppRoutes) so
// this context only owns auth state + the auth API calls — same logic that
// used to live inside App.jsx.
import { createContext, useCallback, useEffect, useState } from "react";

import * as authService from "../services/authService.jsx";
import { getMyProfile } from "../services/profileService.jsx";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);

  const loadMyProfile = useCallback(async () => {
    try {
      const data = await getMyProfile();
      setMyProfile(data.profile || null);
    } catch {
      setMyProfile(null);
    }
  }, []);

  // Restore the session once on mount (same as the old bootstrapSession()).
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await authService.getMe();
        if (cancelled) {
          return;
        }
        setCurrentUser(data.user);
        await loadMyProfile();
      } catch {
        if (!cancelled) {
          setCurrentUser(null);
          setMyProfile(null);
        }
      } finally {
        if (!cancelled) {
          setSessionReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadMyProfile]);

  const login = useCallback(async (loginForm) => {
    const data = await authService.login(loginForm);
    setCurrentUser(data.user || null);
    return data;
  }, []);

  const register = useCallback((formData) => {
    return authService.register(formData);
  }, []);

  const logout = useCallback(async () => {
    const data = await authService.logout();
    setCurrentUser(null);
    setMyProfile(null);
    return data;
  }, []);

  const value = {
    currentUser,
    setCurrentUser,
    myProfile,
    setMyProfile,
    sessionReady,
    loadMyProfile,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
