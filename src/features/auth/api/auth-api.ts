import { baseApi } from "../../../shared/api/base-api";
import type { AuthResponse, AuthSession } from "../../../entities/user";

export interface SignUpRequest {
  email: string;
  password: string;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSession: builder.query<AuthSession | null, void>({
      query: () => ({ url: "/api/auth/get-session", method: "GET" }),
      providesTags: ["Session"],
    }),
    signUp: builder.mutation<AuthResponse, SignUpRequest>({
      query: (body) => ({ url: "/api/auth/sign-up/email", method: "POST", body }),
      invalidatesTags: ["Session"],
    }),
    signIn: builder.mutation<AuthResponse, SignInRequest>({
      query: (body) => ({ url: "/api/auth/sign-in/email", method: "POST", body }),
      invalidatesTags: ["Session"],
    }),
    signOut: builder.mutation<{ success: boolean }, void>({
      query: () => ({ url: "/api/auth/sign-out", method: "POST", body: {} }),
      invalidatesTags: ["Session"],
    }),
  }),
});

export const {
  useGetSessionQuery,
  useSignUpMutation,
  useSignInMutation,
  useSignOutMutation,
} = authApi;
