import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { useAppDispatch } from "../../../app/store/hooks";
import { getApiErrorMessage, isApiError, type ApiError } from "../../../shared/api/api-error";
import { Button } from "../../../shared/ui/button/button";
import { Input } from "../../../shared/ui/input/input";
import { authApi, useSignUpMutation } from "../api/auth-api";
import { presentAuthError } from "../model/auth-error";
import { registerSchema, type RegisterFormValues } from "../model/auth-schemas";
import styles from "./auth-form.module.css";

export function RegisterForm() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [signUp, { isLoading }] = useSignUpMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  const busy = isLoading || isSubmitting;

  const onSubmit = handleSubmit(async (values) => {
    if (busy) {
      return;
    }

    setServerError(null);

    try {
      await signUp({
        email: values.email.trim(),
        password: values.password,
      }).unwrap();

      const session = await dispatch(
        authApi.endpoints.getSession.initiate(undefined, { forceRefetch: true }),
      ).unwrap();

      if (!session) {
        setServerError("Account created, but the session could not be verified. Try signing in.");
        return;
      }

      navigate("/map", { replace: true });
    } catch (error) {
      const apiError: ApiError = isApiError(error)
        ? error
        : {
            status: 0,
            code: "UNKNOWN_ERROR",
            message: getApiErrorMessage(error),
          };
      const presentation = presentAuthError(apiError, "register");

      if (presentation.field) {
        setError(presentation.field, { type: "server", message: presentation.message });
      } else {
        setServerError(presentation.message);
      }
    }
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
