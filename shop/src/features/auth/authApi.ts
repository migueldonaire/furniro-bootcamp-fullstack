import { api } from "../../app/api";

export type User = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
};

export type RegisterRequest = {
  name: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  recaptchaToken: string;
};

export type LoginRequest = { email: string; password: string; captchaToken: string };
export type LoginResponse = { accessToken: string };
export type RegisterResponse = { message: string };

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
    register: builder.mutation<RegisterResponse, RegisterRequest>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
    }),
  }),
});

export const { useGetMeQuery, useLoginMutation, useRegisterMutation } = authApi;
