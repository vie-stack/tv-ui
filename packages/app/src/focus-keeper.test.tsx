import { afterEach, expect, test, vi } from "vitest";
import { createSignal, Show } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Focusable, List } from "@tv-ui/base";
import { AppFrame } from "./frame";
import { FOCUS_GRACE } from "./focus-keeper";

afterEach(() => void vi.useRealTimers());

const page = (gone: () => boolean, hide: () => boolean = () => false) => () => (
  <AppFrame scrollBar={null}>
    <List orientation="vertical">
      <Focusable label="First" width={100} height={100} />
      <Box hidden={hide()}>
        <List orientation="horizontal">
          <Show when={!gone()}>
            <Focusable label="Card" width={100} height={100} autofocus />
          </Show>
          <Focusable label="Beside" width={100} height={100} />
        </List>
      </Box>
    </List>
  </AppFrame>
);

test("a focused node taken off the stage gives the focus, after FOCUS_GRACE, to the nearest focusable still shown", async () => {
  vi.useFakeTimers();
  const [gone, setGone] = createSignal(false);
  const { host } = await mount(page(gone));
  await vi.advanceTimersByTimeAsync(0);
  expect(host.focused()?.props.label).toBe("Card");
  setGone(true);
  await vi.advanceTimersByTimeAsync(0);
  expect(host.focused()?.props.label).toBeUndefined();
  await vi.advanceTimersByTimeAsync(FOCUS_GRACE);
  expect(host.focused()?.props.label).toBe("Beside");
});

test("focus given again within the grace wins, and nothing lands where the focus was hidden", async () => {
  vi.useFakeTimers();
  const [gone, setGone] = createSignal(false);
  const [hide, setHide] = createSignal(false);
  const { host } = await mount(page(gone, hide));
  await vi.advanceTimersByTimeAsync(0);
  setHide(true);
  setGone(true);
  await vi.advanceTimersByTimeAsync(FOCUS_GRACE);
  expect(host.focused()?.props.label).toBe("First");
});

test("keepFocus={false} leaves it", async () => {
  vi.useFakeTimers();
  const [gone, setGone] = createSignal(false);
  const { host } = await mount(() => (
    <AppFrame scrollBar={null} keepFocus={false}>
      <Show when={!gone()}>
        <Focusable label="Card" width={100} height={100} autofocus />
      </Show>
      <Focusable label="Other" width={100} height={100} />
    </AppFrame>
  ));
  await vi.advanceTimersByTimeAsync(0);
  setGone(true);
  await vi.advanceTimersByTimeAsync(FOCUS_GRACE * 2);
  expect(host.focused()?.props.label).toBeUndefined();
});
