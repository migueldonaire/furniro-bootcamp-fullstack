/// <reference types="jest" />

import { RecaptchaService } from "./recaptcha.service";

const fetchMock = jest.fn();
global.fetch = fetchMock as unknown as typeof fetch;

function googleReply(body: unknown, ok = true) {
  return { ok, json: () => Promise.resolve(body) };
}

describe("RecaptchaService.verify", () => {
  const service = new RecaptchaService();
  const originalSecret = process.env.RECAPTCHA_SECRET;

  beforeEach(() => {
    fetchMock.mockReset();
    process.env.RECAPTCHA_SECRET = "test-secret";
  });

  afterAll(() => {
    if (originalSecret === undefined) delete process.env.RECAPTCHA_SECRET;
    else process.env.RECAPTCHA_SECRET = originalSecret;
  });

  it("returns true when Google says success", async () => {
    fetchMock.mockResolvedValue(googleReply({ success: true }));
    await expect(service.verify("browser-token")).resolves.toBe(true);
  });

  it("returns false when Google says the token is not valid", async () => {
    fetchMock.mockResolvedValue(googleReply({ success: false }));
    await expect(service.verify("browser-token")).resolves.toBe(false);
  });

  it("returns false when Google answers with an HTTP error", async () => {
    fetchMock.mockResolvedValue(googleReply({}, false));
    await expect(service.verify("browser-token")).resolves.toBe(false);
  });

  it("sends the secret and the token to siteverify as a form", async () => {
    fetchMock.mockResolvedValue(googleReply({ success: true }));
    await service.verify("browser-token");

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://www.google.com/recaptcha/api/siteverify");
    const body = options.body as URLSearchParams;
    expect(body.get("secret")).toBe("test-secret");
    expect(body.get("response")).toBe("browser-token");
  });

  it("throws when RECAPTCHA_SECRET is missing", async () => {
    delete process.env.RECAPTCHA_SECRET;
    await expect(service.verify("browser-token")).rejects.toThrow(
      "RECAPTCHA_SECRET is not defined",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
