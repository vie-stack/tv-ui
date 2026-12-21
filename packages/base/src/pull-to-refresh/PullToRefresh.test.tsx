import { beforeEach, expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount, type TestHost, type TestNode } from "@tv-ui/adapter-test";
import type { HostPullTarget } from "../host";
import { Box } from "../host";
import { PULL_TO_REFRESH_LABELS, PullToRefresh, type PullPhase, type PullToRefreshControl, type PullToRefreshState } from ".";

let host: TestHost;
let target: HostPullTarget | undefined;
beforeEach(() => {
  host = createTestHost();
  target = undefined;
  host.pullTarget = (_node, t) => {
    target = t;
    return () => (target = undefined);
  };
});

/** The page's box (the one the pull moves) and the indicator's, by the test ids the page carries. */
const parts = (root: TestNode) => {
  const page = root.find((n) => n.props.label === "page")!.parent!;
  const indicator = page.parent!.children[0]!;
  return { page, indicator };
};
const pull = (to: number, steps = 10) => {
  for (let i = 1; i <= steps; i++) {
    target!.onPullMove((to * i) / steps);
    flush();
  }
};

const ui = (props: Partial<Parameters<typeof PullToRefresh>[0]> = {}) => () => (
  <PullToRefresh width={1000} height={800} indicatorHeight={100} dot={{ color: "#ffffffff" }} {...props}>
    <Box label="page" width={1000} height={2000} />
  </PullToRefresh>
);

test("a pull moves the page down with the indicator just above it; short of the threshold it springs back and refreshes nothing", async () => {
  let refreshed = 0;
  const { root } = await mount(ui({ onRefresh: () => refreshed++ }), host);
  const { page, indicator } = parts(root);
  expect(page.get("y")).toBe(0);
  expect(indicator.get("alpha")).toBe(0);
  expect(target!.onPullStart("touch")).toBe(true);
  pull(60);
  const y = page.get("y") as number;
  expect(y).toBeGreaterThan(40);
  expect(y).toBeLessThan(60);
  expect(indicator.get("y")).toBeCloseTo(y - 100, 6);
  expect(indicator.get("alpha")).toBe(1);
  target!.onPullEnd(false);
  host.advance(800);
  expect(page.get("y")).toBe(0);
  expect(indicator.get("alpha")).toBe(0);
  expect(refreshed).toBe(0);
  expect(host.frameListeners).toBe(0);
});

test("let go past the threshold, onRefresh runs and the page is held at the indicator's height until its promise settles", async () => {
  let resolve!: () => void;
  const phases: PullPhase[] = [];
  let calls = 0;
  const { root } = await mount(
    ui({
      onRefresh: () => {
        calls++;
        return new Promise<void>((r) => (resolve = r));
      },
      onPhaseChange: (p) => phases.push(p),
    }),
    host,
  );
  const { page } = parts(root);
  target!.onPullStart("touch");
  pull(400);
  expect(page.get("y")).toBeGreaterThanOrEqual(100);
  expect(page.get("y")).toBeLessThan(250);
  target!.onPullEnd(false);
  expect(calls).toBe(1);
  host.advance(800);
  expect(page.get("y")).toBe(100);
  expect(host.spoken).toContain(PULL_TO_REFRESH_LABELS.refreshing);
  // No new pull while it refreshes.
  expect(target!.onPullStart("touch")).toBe(false);
  resolve();
  await Promise.resolve();
  await Promise.resolve();
  host.advance(800);
  expect(page.get("y")).toBe(0);
  expect(phases).toEqual(["pull", "armed", "refreshing", "settle", "idle"]);
});

test("disabled takes no pull; refreshing and control's refresh() show it held without one; labels change in place", async () => {
  const [refreshing, setRefreshing] = createSignal(false);
  const [disabled, setDisabled] = createSignal(true);
  const [lang, setLang] = createSignal("en");
  let control!: PullToRefreshControl;
  let seen: PullToRefreshState | undefined;
  const { root } = await mount(
    () => (
      <PullToRefresh
        width={1000}
        height={800}
        indicatorHeight={100}
        refreshing={refreshing()}
        disabled={disabled()}
        control={(c) => (control = c)}
        labels={{ refreshing: lang() === "vi" ? "Đang làm mới…" : "Refreshing…" }}
        indicator={(state) => {
          seen = state;
          return <Box width={10} height={10} />;
        }}
      >
        <Box label="page" width={1000} height={2000} />
      </PullToRefresh>
    ),
    host,
  );
  const { page } = parts(root);
  expect(target!.onPullStart("touch")).toBe(false);
  setDisabled(false);
  flush();
  expect(target!.onPullStart("mouse")).toBe(true);
  target!.onPullEnd(true);
  setRefreshing(true);
  flush();
  host.advance(800);
  expect(page.get("y")).toBe(100);
  expect(seen!.phase()).toBe("refreshing");
  expect(seen!.label()).toBe("Refreshing…");
  setLang("vi");
  flush();
  expect(seen!.label()).toBe("Đang làm mới…");
  setRefreshing(false);
  flush();
  host.advance(800);
  expect(page.get("y")).toBe(0);
  control.refresh();
  host.advance(800);
  // No onRefresh and not refreshing: it shows and springs back.
  expect(page.get("y")).toBe(0);
  expect(seen!.phase()).toBe("idle");
});

test("without the adapter's extension it draws the page as it is and takes nothing", async () => {
  const plain = createTestHost();
  const { root } = await mount(ui(), plain);
  expect(parts(root).page.get("y")).toBe(0);
  expect(target).toBeUndefined();
});
