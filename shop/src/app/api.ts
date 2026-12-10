import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { sessionExpired } from "../features/auth/authSlice";
import type { RootState } from "./store";

export type Health = { status: string; version: string; database: string };

// FUR-179: the tokens travel in HttpOnly cookies that JavaScript cannot read.
// credentials: "include" tells the browser to send those cookies in every request.
const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL, // http://localhost:3000/api/v1
  credentials: "include",
});

// A 401 from these URLs is not "the access token has expired": we never refresh for them
const URLS_WITHOUT_REFRESH = ["/auth/login", "/auth/refresh", "/auth/logout"];

// If several requests get a 401 at the same time, they all wait for the SAME refresh
let refreshInProgress: Promise<boolean> | null = null;

function refreshSession(...[, apiContext, extraOptions]: Parameters<typeof rawBaseQuery>) {
  refreshInProgress ??= Promise.resolve(
    rawBaseQuery({ url: "/auth/refresh", method: "POST" }, apiContext, extraOptions),
  )
    .then((result) => !result.error)
    .finally(() => {
      refreshInProgress = null;
    });
  return refreshInProgress;
}

// The access token lasts 5 minutes. When a request gets a 401, we ask for a new one
// with POST /auth/refresh (it uses the refresh_token cookie) and repeat the request once.
const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  apiContext,
  extraOptions,
) => {
  const result = await rawBaseQuery(args, apiContext, extraOptions);
  const url = typeof args === "string" ? args : args.url;
  if (result.error?.status !== 401 || URLS_WITHOUT_REFRESH.includes(url)) {
    return result;
  }

  const refreshed = await refreshSession(args, apiContext, extraOptions);
  if (refreshed) {
    return rawBaseQuery(args, apiContext, extraOptions);
  }

  // The refresh token is not valid either (7 days, or logout in another tab).
  // Only if the user was signed in: a visitor without a session is not "expired".
  if ((apiContext.getState() as RootState).auth.isSignedIn) {
    apiContext.dispatch(sessionExpired());
    apiContext.dispatch(api.util.resetApiState()); // forget the data of that user
  }
  return result;
};

// The ONLY createApi of the app. Do not add your endpoints here:
// each feature adds its own in its folder with api.injectEndpoints
// (see src/features/README.md). That way two pairs never edit this file.
export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Product", "Category", "Order", "Me"],
  endpoints: (builder) => ({
    getHealth: builder.query<Health, void>({ query: () => "/health" }),
  }),
});

export const { useGetHealthQuery } = api;
