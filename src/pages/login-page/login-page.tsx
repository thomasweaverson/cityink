import { Link } from "react-router";
import { AuthLayout } from "../../features/auth/ui/auth-layout";
import { LoginForm } from "../../features/auth/ui/login-form";

export function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to open your personal map."
      footer={
        <p>
          New to cityink? <Link to="/register">Create an account</Link>
        </p>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
