import { api } from "../../app/api";
import { loggedIn } from "./authSlice";

export type User = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
};

export type LoginRequest = { email: string; password: string; captchaToken: string };
export type LoginResponse = { message: string }; // the tokens come in HttpOnly cookies
// app: "backoffice" makes the link of the email open the backoffice
export type ForgotPasswordRequest = { email: string; app: "backoffice" };
export type ResetPasswordRequest = { token: string; password: string };
export type MessageResponse = { message: string };

const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMe: builder.query<User, void>({
      query: () => "/auth/me",
      providesTags: ["Me"],
      // When the cookie is still valid (after reloading the page), this is how we
      // know that there is a session: GET /auth/me answers OK -> loggedIn()
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(loggedIn());
        } catch {
          // No session: nothing to do
        }
      },
    }),
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["Me"], // ask GET /auth/me again, now with the cookie
    }),
    // The API revokes the refresh token and deletes the two cookies
    logout: builder.mutation<{ message: string }, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
    }),
    forgotPassword: builder.mutation<MessageResponse, ForgotPasswordRequest>({
      query: (body) => ({ url: "/auth/forgot-password", method: "POST", body }),
    }),
    resetPassword: builder.mutation<MessageResponse, ResetPasswordRequest>({
      query: (body) => ({ url: "/auth/reset-password", method: "POST", body }),
    }),
  }),
});

export const {
  useGetMeQuery,
  useLazyGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
