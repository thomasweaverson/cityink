import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { useAppDispatch } from "../../../app/store/hooks";
import { resetUi } from "../../../app/store/ui-slice";
import { baseApi } from "../../../shared/api/base-api";
import { isApiError, toApiError } from "../../../shared/api/api-error";
import { getApiErrorUserMessage } from "../../../shared/api/api-error-user-message";
import { resetEditor } from "../../drawing-tools";
import { resetSyncState } from "../../map-objects";
import { authApi } from "../api/auth-api";

export function useLogout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logout = useCallback(async () => {
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await dispatch(authApi.endpoints.signOut.initiate()).unwrap();
    } catch (logoutError) {
      if (!(isApiError(logoutError) && logoutError.status === 401)) {
        setError(getApiErrorUserMessage(toApiError(logoutError)));
        setIsLoading(false);
        return;
      }
    }

    dispatch(resetEditor());
    dispatch(resetSyncState());
    dispatch(resetUi());
    dispatch(baseApi.util.resetApiState());
    navigate("/login", { replace: true });
  }, [dispatch, isLoading, navigate]);

  return { logout, isLoading, error };
}
