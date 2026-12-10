import { describe, expect, it } from "vitest";
import authReducer, { loggedIn, loggedOut, sessionExpired } from "./authSlice";

describe("authSlice", () => {
  it("starts without a session and without the expired notice", () => {
    expect(authReducer(undefined, { type: "init" })).toEqual({
      isSignedIn: false,
      sessionExpired: false,
    });
  });

  it("loggedIn marks the session as open and hides the expired notice", () => {
    const state = authReducer({ isSignedIn: false, sessionExpired: true }, loggedIn());
    expect(state).toEqual({ isSignedIn: true, sessionExpired: false });
  });

  it("loggedOut closes the session without the expired notice", () => {
    const state = authReducer({ isSignedIn: true, sessionExpired: false }, loggedOut());
    expect(state).toEqual({ isSignedIn: false, sessionExpired: false });
  });

  it("sessionExpired closes the session and turns on the notice", () => {
    const state = authReducer({ isSignedIn: true, sessionExpired: false }, sessionExpired());
    expect(state).toEqual({ isSignedIn: false, sessionExpired: true });
  });

  it("returns a new object and does not change the old one", () => {
    const before = { isSignedIn: true, sessionExpired: false };
    const after = authReducer(before, loggedOut());
    expect(before).toEqual({ isSignedIn: true, sessionExpired: false });
    expect(after).not.toBe(before);
  });
});
