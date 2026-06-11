// Register page: branding shell + register form.
import { AuthLayout } from "../components/auth/AuthLayout";
import { RegisterForm } from "../components/auth/RegisterForm";

export function RegisterPage({ form, loading, onChange, onSubmit, onNavigate }) {
  return (
    <AuthLayout active="register" onNavigate={onNavigate}>
      <RegisterForm
        form={form}
        loading={loading}
        onChange={onChange}
        onSubmit={onSubmit}
        onGoLogin={() => onNavigate("/login")}
      />
    </AuthLayout>
  );
}
