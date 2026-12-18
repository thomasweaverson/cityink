import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useAppDispatch } from "../../../app/store/hooks";
import { baseApi } from "../../../shared/api/base-api";
import { toApiError, type ApiError } from "../../../shared/api/api-error";
import {
  bootstrapWorkspace,
  type WorkspaceBootstrapStage,
} from "./bootstrap-workspace";
import { createAuthNoticeState, SESSION_EXPIRED_NOTICE } from "./auth-notice";

type WorkspaceBootstrapStatus = "loading" | "ready" | "error";

export function useWorkspaceBootstrap() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [status, setStatus] = useState<WorkspaceBootstrapStatus>("loading");
  const [error, setError] = useState<ApiError | null>(null);
  const [errorStage, setErrorStage] = useState<WorkspaceBootstrapStage | null>(null);
  const startedRef = useRef(false);

  const run = useCallback(async () => {
    setStatus("loading");
    setError(null);
    setErrorStage(null);

    const result = await dispatch(bootstrapWorkspace());

    if (bootstrapWorkspace.fulfilled.match(result)) {
      setStatus("ready");
      return;
    }

    const payload = bootstrapWorkspace.rejected.match(result)
      ? result.payload
      : undefined;

    if (!payload) {
      setError(toApiError(undefined));
      setErrorStage("session");
      setStatus("error");
      return;
    }

    if (payload.stage === "session" && payload.error.status === 401) {
      dispatch(baseApi.util.resetApiState());
      navigate("/login", {
        replace: true,
        state: createAuthNoticeState(SESSION_EXPIRED_NOTICE),
      });
      return;
    }

    setError(payload.error);
    setErrorStage(payload.stage);
    setStatus("error");
  }, [dispatch, navigate]);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }

    startedRef.current = true;
    void run();
  }, [run]);

  return { status, error, errorStage, retry: run };
}
