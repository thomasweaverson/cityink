import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { useAppDispatch } from "../../../app/store/hooks";
import type { AuthSession } from "../../../entities/user";
import { getApiErrorMessage, toApiError } from "../../../shared/api/api-error";
import { getApiErrorUserMessage } from "../../../shared/api/api-error-user-message";
import { authApi } from "../api/auth-api";
import { presentAuthError } from "./auth-error";

export interface AuthCredentials {
  email: string;
  password: string;
}

interface AuthRequestResult {
  unwrap: () => Promise<unknown>;
}

type AuthRequestTrigger = (credentials: AuthCredentials) => AuthRequestResult;
type AuthMode = "login" | "register";
type AuthField = "email" | "password";

interface UseAuthSubmissionOptions {
  mode: AuthMode;
  submitRequest: AuthRequestTrigger;
  setFieldError: (field: AuthField, message: string) => void;
  missingSessionMessage: string;
}

interface UseAuthSubmissionResult {
  serverError: string | null;
  submitCredentials: (values: AuthCredentials) => Promise<void>;
}

export function useAuthSubmission({
  mode,
  submitRequest,
  setFieldError,
  missingSessionMessage,
}: UseAuthSubmissionOptions): UseAuthSubmissionResult {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const submitCredentials = useCallback(
    async (values: AuthCredentials) => {
      setServerError(null);

      try {
        await submitRequest({
          email: values.email.trim(),
          password: values.password,
        }).unwrap();
      } catch (error) {
        const presentation = presentAuthError(
          toApiError(error, getApiErrorMessage(error)),
          mode,
        );

        if (presentation.field) {
          setFieldError(presentation.field, presentation.message);
        } else {
          setServerError(presentation.message);
        }

        return;
      }

      let session: AuthSession | null;

      try {
        session = await dispatch(
          authApi.endpoints.getSession.initiate(undefined, { forceRefetch: true }),
        ).unwrap();
      } catch (error) {
        setServerError(
          `${missingSessionMessage} ${getApiErrorUserMessage(toApiError(error))}`,
        );
        return;
      }

      if (!session) {
        setServerError(missingSessionMessage);
        return;
      }

      navigate("/map", { replace: true });
    },
    [dispatch, missingSessionMessage, mode, navigate, setFieldError, submitRequest],
  );

  return { serverError, submitCredentials };
}
