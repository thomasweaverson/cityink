import { Link, useLocation } from "react-router";
import { AuthLayout, LoginForm, readAuthNotice } from "../../features/auth";

export function LoginPage() {
  const location = useLocation();
  const notice = readAuthNotice(location.state);

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to open your personal map."
      notice={notice}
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
