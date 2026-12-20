/**
 * The test-only provider base-URL override. In a development or test process it needs only
 * PARALLAX_ALLOW_TEST_GOOGLE=1. In a production build it is ignored unless the data directory also
 * holds the marker file `.parallax-test-harness`, which only the test runner creates: setting an
 * environment variable on a deployment is never enough to point a member's key somewhere else.
 * (Callers still accept loopback addresses only.)
 */
export const HARNESS_MARKER = ".parallax-test-harness";

export function testOverrideAllowed(o: { allowFlag: string | undefined; nodeEnv: string | undefined; markerPresent: boolean }): boolean {
  if (o.allowFlag !== "1") return false;
  return o.nodeEnv !== "production" || o.markerPresent;
}
