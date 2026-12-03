export type UserAgentSummary = {
  browser: string;
  os: string;
  isMobile: boolean;
};

const browsers: Array<[RegExp, string]> = [
  [/\bEdg(?:e|A|iOS)?\//, "Edge"],
  [/\bOPR\/|\bOpera\b/, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\bYaBrowser\//, "Yandex"],
  [/\bFirefox\/|\bFxiOS\//, "Firefox"],
  [/\bChrome\/|\bCriOS\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"]
];

const systems: Array<[RegExp, string]> = [
  [/\biPhone\b/, "iPhone"],
  [/\biPad\b/, "iPad"],
  [/\bAndroid\b/, "Android"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bWindows\b/, "Windows"],
  [/\bMac OS X\b|\bMacintosh\b/, "macOS"],
  [/\bLinux\b/, "Linux"]
];

export function summarizeUserAgent(userAgent: string): UserAgentSummary {
  const browser = browsers.find(([pattern]) => pattern.test(userAgent))?.[1] ?? "";
  const os = systems.find(([pattern]) => pattern.test(userAgent))?.[1] ?? "";
  return {
    browser,
    os,
    isMobile: /\bMobile\b|\biPhone\b|\bAndroid\b/.test(userAgent)
  };
}
