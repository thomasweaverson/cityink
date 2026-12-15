import { Link } from "react-router";
import { AuthLayout } from "../../features/auth/ui/auth-layout";
import { RegisterForm } from "../../features/auth/ui/register-form";

export function RegisterPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start marking the places, routes and areas that matter to you."
      footer={
        <p>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
