import { describe, expect, it } from "vitest";
import { fetchPublicText, isPublicAddress } from "@/lib/security/public-fetch";

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "::ffff:a9fe:a9fe",
    "not-an-ip"
  ])("blocks %s", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });

  it.each(["8.8.8.8", "1.1.1.1", "93.184.216.34", "::ffff:8.8.8.8", "::ffff:808:808", "2606:4700::1111"])(
    "allows %s",
    (address) => {
      expect(isPublicAddress(address)).toBe(true);
    }
  );
});

describe("fetchPublicText", () => {
  it.each([
    "http://127.0.0.1:3000/",
    "http://[::1]/",
    "http://169.254.169.254/latest/meta-data/",
    "http://2130706433/",
    "http://0x7f000001/"
  ])("rejects literal non-public address %s without connecting", async (url) => {
    await expect(fetchPublicText(url)).rejects.toThrow(/Blocked non-public address/);
  });

  it("rejects hostnames that resolve to loopback", async () => {
    await expect(fetchPublicText("http://localhost/")).rejects.toThrow(/Blocked non-public address/);
  });

  it("rejects unsupported protocols", async () => {
    await expect(fetchPublicText("file:///etc/passwd")).rejects.toThrow(/Unsupported protocol/);
  });
});
