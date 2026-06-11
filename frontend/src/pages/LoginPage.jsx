// Login page: branding shell + login form.
import { AuthLayout } from "../components/auth/AuthLayout";
import { LoginForm } from "../components/auth/LoginForm";

export function LoginPage({ form, loading, onChange, onSubmit, onNavigate }) {
  return (
    <AuthLayout active="login" onNavigate={onNavigate}>
      <LoginForm
        form={form}
        loading={loading}
        onChange={onChange}
        onSubmit={onSubmit}
        onGoRegister={() => onNavigate("/register")}
      />
    </AuthLayout>
  );
}
