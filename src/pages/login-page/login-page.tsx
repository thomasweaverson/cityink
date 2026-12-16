import { Link } from "react-router";
import { AuthLayout, LoginForm } from "../../features/auth";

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
