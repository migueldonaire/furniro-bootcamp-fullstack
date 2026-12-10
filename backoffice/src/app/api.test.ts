import { afterEach, describe, expect, it, vi } from "vitest";
import { loggedIn } from "../features/auth/authSlice";
import { api } from "./api";
import { makeStore } from "./store";

// Two endpoints only for these tests
const testApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getPrivate: builder.query<{ ok: boolean }, string>({ query: (id) => `/private/${id}` }),
    tryLogin: builder.mutation<unknown, void>({
      query: () => ({ url: "/auth/login", method: "POST" }),
    }),
  }),
});

function json(status: number, body: unknown = {}) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

// The fake API answers each request with the next status of the list
function fakeApi(...statuses: number[]) {
  const fetchMock = vi.fn(() => json(statuses.shift() ?? 500, { ok: true }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// fetchBaseQuery calls fetch(request): we read the URL of each request
function calledUrls(fetchMock: { mock: { calls: unknown[][] } }) {
  return fetchMock.mock.calls.map((call) => (call[0] as Request).url);
}

function signedInStore() {
  const store = makeStore();
  store.dispatch(loggedIn());
  return store;
}

describe("app/api.ts: renew the session with the refresh token", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("after a 401, refreshes the session and repeats the request", async () => {
    const fetchMock = fakeApi(401, 200, 200);
    const store = signedInStore();

    const result = await store.dispatch(testApi.endpoints.getPrivate.initiate("1"));

    expect(result.data).toEqual({ ok: true });
    expect(calledUrls(fetchMock)).toEqual([
      expect.stringMatching(/\/private\/1$/),
      expect.stringMatching(/\/auth\/refresh$/),
      expect.stringMatching(/\/private\/1$/),
    ]);
  });

  it("if the refresh also answers 401 while signed in, the session has expired", async () => {
    fakeApi(401, 401);
    const store = signedInStore();

    await store.dispatch(testApi.endpoints.getPrivate.initiate("1"));

    expect(store.getState().auth).toEqual({ isSignedIn: false, sessionExpired: true });
  });

  it("a visitor without a session does not get the expired notice", async () => {
    fakeApi(401, 401);
    const store = makeStore();

    await store.dispatch(testApi.endpoints.getPrivate.initiate("1"));

    expect(store.getState().auth.sessionExpired).toBe(false);
  });

  it("two requests with a 401 at the same time make only one refresh", async () => {
    const fetchMock = vi.fn((request: Request) =>
      request.url.endsWith("/auth/refresh")
        ? json(200)
        : json(fetchMock.mock.calls.length <= 2 ? 401 : 200),
    );
    vi.stubGlobal("fetch", fetchMock);
    const store = signedInStore();

    await Promise.all([
      store.dispatch(testApi.endpoints.getPrivate.initiate("1")),
      store.dispatch(testApi.endpoints.getPrivate.initiate("2")),
    ]);

    const refreshCalls = calledUrls(fetchMock).filter((url) => url.endsWith("/auth/refresh"));
    expect(refreshCalls).toHaveLength(1);
  });

  it("a 401 from /auth/login does not try to refresh", async () => {
    const fetchMock = fakeApi(401);
    const store = makeStore();

    await store.dispatch(testApi.endpoints.tryLogin.initiate());

    expect(calledUrls(fetchMock)).toEqual([expect.stringMatching(/\/auth\/login$/)]);
  });
});
