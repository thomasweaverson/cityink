import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { useSignInMutation } from "../api/auth-api";
import { loginSchema, type LoginFormValues } from "../model/auth-schemas";
import { useAuthSubmission } from "../model/use-auth-submission";
import styles from "./auth-form.module.css";

export function LoginForm() {
  const [signIn, { isLoading }] = useSignInMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { serverError, submitCredentials } = useAuthSubmission({
    mode: "login",
    submitRequest: signIn,
    setFieldError: (field, message) => {
      setError(field, { type: "server", message });
    },
    missingSessionMessage: "Could not establish a session. Please try again.",
  });

  const busy = isLoading || isSubmitting;

  const onSubmit = handleSubmit(async (values) => {
    if (busy) {
      return;
    }

    await submitCredentials(values);
  });

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {serverError ? (
        <div className={styles.formError} role="alert">
          {serverError}
        </div>
      ) : null}
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        disabled={busy}
        error={errors.email?.message}
        {...register("email")}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Your password"
        disabled={busy}
        error={errors.password?.message}
        {...register("password")}
      />
      <Button type="submit" size="lg" isLoading={busy} className={styles.submit}>
        Sign in
      </Button>
    </form>
  );
}
