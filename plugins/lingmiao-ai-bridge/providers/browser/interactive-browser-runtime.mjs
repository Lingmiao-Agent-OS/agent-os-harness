// P0 record validation, independent of browser discovery or downloads.
export function interactiveBrowserRecord({ executable, browserVersion, platform, architecture, binaryArchitectures }) {
  if (platform !== 'darwin') throw new Error('Interactive App P0 is macOS only');
  if (typeof executable !== 'string' || !executable.startsWith('/') || /headless/i.test(executable) ||
      !/(?:\/Chromium\.app\/Contents\/MacOS\/Chromium|\/Google Chrome for Testing\.app\/Contents\/MacOS\/Google Chrome for Testing)$/.test(executable)) {
    throw new Error('Full Playwright Chromium is required (Headless Shell is not supported)');
  }
  const expected = architecture === 'arm64' ? 'arm64' : architecture === 'x64' ? 'x86_64' : '';
  if (!expected || !binaryArchitectures.includes(expected)) throw new Error('Chromium architecture does not match native Node runtime');
  if (typeof browserVersion !== 'string' || !/^\d+(\.\d+){1,3}$/.test(browserVersion)) throw new Error('Invalid Chromium version');
  return { schemaVersion: 1, browserPath: executable, browserVersion,
    platform, arch: expected === 'arm64' ? 'aarch64' : expected, kind: 'full-chromium' };
}
