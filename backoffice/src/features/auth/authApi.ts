import { api } from "../../app/api";

export type User = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
};

export type LoginRequest = { email: string; password: string; captchaToken: string };
export type LoginResponse = { accessToken: string };
// app: "backoffice" makes the link of the email open the backoffice
export type ForgotPasswordRequest = { email: string; app: "backoffice" };
export type ResetPasswordRequest = { token: string; password: string };
export type MessageResponse = { message: string };

const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMe: builder.query<User, void>({ query: () => "/auth/me" }),
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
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
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
