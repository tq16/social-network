// App is intentionally tiny: it only wires global providers around the router.
// All pages, state and handlers live under routes/, pages/, components/, etc.
import { AuthProvider } from "./context/AuthContext";
import { AppRoutes } from "./routes/AppRoutes";

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

