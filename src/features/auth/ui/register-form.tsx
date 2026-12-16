import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { useSignUpMutation } from "../api/auth-api";
import { registerSchema, type RegisterFormValues } from "../model/auth-schemas";
import { useAuthSubmission } from "../model/use-auth-submission";
import styles from "./auth-form.module.css";

export function RegisterForm() {
  const [signUp, { isLoading }] = useSignUpMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });
  const { serverError, submitCredentials } = useAuthSubmission({
    mode: "register",
    submitRequest: signUp,
    setFieldError: (field, message) => {
      setError(field, { type: "server", message });
    },
    missingSessionMessage:
      "Account created, but the session could not be verified. Try signing in.",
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
        autoComplete="new-password"
        placeholder="At least 8 characters"
        disabled={busy}
        error={errors.password?.message}
        {...register("password")}
      />
      <Input
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        disabled={busy}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button type="submit" size="lg" isLoading={busy} className={styles.submit}>
        Create account
      </Button>
    </form>
  );
}
