import { expect, test } from "vitest";
import { createEffect, createSignal, flush, Show } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Focusable, List, useFocus, useHost, type HostNode } from "@tv-ui/base";
import { forgetFocus, keepLists, useFocusMemory } from "./focus-memory";

const tick = async () => {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
    flush();
  }
};

function Screen(props: { name: string; railCount?: () => number; onLists?: (lists: HostNode[]) => void }) {
  const lists: HostNode[] = [];
  const count = () => props.railCount?.() ?? 20;
  return (
    <List
      orientation="vertical"
      width={800}
      height={250}
      ref={(n: HostNode) => {
        lists[0] = n;
        props.onLists?.(lists);
      }}
    >
      {[0, 1, 2].map((row) => (
        <List
          width={400}
          height={100}
          ref={(n: HostNode) => {
            lists[row + 1] = n;
            props.onLists?.(lists);
          }}
        >
          {Array.from({ length: row === 0 ? count() : 16 }, (_, i) => (
            <Focusable label={`${props.name} ${row}.${i}`} width={100} height={100} autofocus={row === 0 && i === 0} />
          ))}
        </List>
      ))}
    </List>
  );
}

/** The first list's first item of a `Screen` mounted in `root`. */
const firstOf = (host: { childNodes?(node: HostNode): readonly HostNode[] }, root: HostNode): HostNode => {
  let node = root;
  for (let next = host.childNodes!(node)[0]; next; next = host.childNodes!(node)[0]) node = next;
  return node;
};

function setup(railCount?: () => number) {
  const [entry, setEntry] = createSignal("a");
  let frame: HostNode | undefined;
  let lists: HostNode[] = [];
  function App() {
    useFocusMemory(() => frame, entry);
    return (
      <Box width={800} height={600} ref={(n: HostNode) => (frame = n)}>
        <Show when={entry()} keyed>
          {(name) => <Screen name={name} railCount={name === "a" ? railCount : undefined} onLists={(l) => (lists = l)} />}
        </Show>
      </Box>
    );
  }
  return { App, setEntry, lists: () => lists };
}

test("a screen shown again gets its focus and every list's scroll back; forgetFocus clears both", async () => {
  forgetFocus("a");
  forgetFocus("b");
  const { App, setEntry, lists } = setup();
  const { host } = await mount(() => <App />);
  await tick();
  expect(host.focused()?.label).toBe("a 0.0");
  // Scroll rail 0 to item 10, rail 1 to item 6, then focus rail 2 item 3.
  for (let i = 0; i < 10; i++) host.key("right");
  expect(host.focused()?.label).toBe("a 0.10");
  host.key("down");
  for (let i = 0; i < 6; i++) host.key("right");
  expect(host.focused()?.label).toBe("a 1.6");
  host.key("down");
  for (let i = 0; i < 3; i++) host.key("right");
  expect(host.focused()?.label).toBe("a 2.3");
  await tick();
  const saved = lists().map((l) => host.listState!(l)!);
  expect(saved[1]!.offset).toBe(1000);
  expect(saved[2]!.offset).toBe(600);
  expect(saved[3]!.offset).toBe(300);

  // Navigate away and come back.
  setEntry("b");
  await tick();
  expect(host.focused()?.label).toBe("b 0.0");
  host.key("right");
  setEntry("a");
  await tick();
  expect(host.focused()?.label).toBe("a 2.3");
  const restored = lists().map((l) => host.listState!(l)!);
  expect(restored[0]!.offset).toBe(saved[0]!.offset);
  expect(restored[1]!.offset).toBe(1000);
  expect(restored[1]!.selected).toBe(10);
  expect(restored[2]!.offset).toBe(600);
  expect(restored[2]!.selected).toBe(6);
  expect(restored[3]!.offset).toBe(300);

  // Navigating up into rail 1 and rail 0 lands on their remembered items.
  host.key("up");
  expect(host.focused()?.label).toBe("a 1.6");
  host.key("up");
  expect(host.focused()?.label).toBe("a 0.10");

  // Opening anew forgets focus and scroll positions.
  forgetFocus("b");
  setEntry("b");
  await tick();
  expect(host.focused()?.label).toBe("b 0.0");
  expect(host.listState!(lists()[1]!)!.offset).toBe(0);
});

test("a rail whose restored offset is past the first page lands once the next page arrives", async () => {
  forgetFocus("a");
  forgetFocus("b");
  const [count, setCount] = createSignal(24);
  const { App, setEntry, lists } = setup(count);
  const { host } = await mount(() => <App />);
  await tick();
  // Scroll rail 0 to item 18 (offset 1800, beyond a 12-item page 1 whose max is 800).
  for (let i = 0; i < 18; i++) host.key("right");
  expect(host.focused()?.label).toBe("a 0.18");
  host.key("down");
  host.key("down");
  expect(host.focused()?.label).toBe("a 2.0");
  await tick();

  // Leave and return with only page 1 (12 items) loaded at first.
  setEntry("b");
  await tick();
  setCount(12);
  setEntry("a");
  await tick();
  expect(host.focused()?.label).toBe("a 2.0");
  expect(host.listState!(lists()[1]!)!.offset).toBe(800);

  // Page 2 arrives: notifyScroll triggers restore and rail 0 lands at 1800, selected 18.
  setCount(24);
  flush();
  host.notifyScroll(lists()[1]!);
  await tick();
  expect(host.listState!(lists()[1]!)!.offset).toBe(1800);
  expect(host.listState!(lists()[1]!)!.selected).toBe(18);
});

test("keepLists: the lists of a part dropped and made again go back where they were", async () => {
  const [shown, setShown] = createSignal(true);
  let part: HostNode | undefined;
  let lists: HostNode[] = [];
  const { host } = await mount(() => (
    <Box width={800} height={600}>
      <Show when={shown()}>
        <Box ref={(n: HostNode) => (part = n)}>
          <Screen name="part" onLists={(l) => (lists = l)} />
        </Box>
      </Show>
    </Box>
  ));
  await tick();
  // Nothing moved: nothing to keep.
  expect(keepLists(host, part!)).toBeUndefined();
  for (let i = 0; i < 10; i++) host.key("right");
  const was = host.listState!(lists[1]!)!;
  expect(was.offset).toBe(1000);
  const restore = keepLists(host, part!)!;
  setShown(false);
  await tick();
  setShown(true);
  await tick();
  expect(host.listState!(lists[1]!)!.offset).toBe(0);
  restore(part!);
  await tick();
  expect(host.listState!(lists[1]!)).toMatchObject({ offset: was.offset, selected: was.selected });
});

test("the root may change with the entry: one of two screens kept mounted has its own focus and lists", async () => {
  forgetFocus("a");
  forgetFocus("b");
  const [entry, setEntry] = createSignal("a");
  const roots: Record<string, HostNode> = {};
  function App() {
    useFocusMemory(() => roots[entry()], entry);
    return (
      <Box width={800} height={600}>
        {["a", "b"].map((name) => (
          <Box ref={(n: HostNode) => (roots[name] = n)}>
            <Screen name={name} />
          </Box>
        ))}
      </Box>
    );
  }
  const { host } = await mount(() => <App />);
  await tick();
  host.focus(firstOf(host, roots.a!));
  for (let i = 0; i < 3; i++) host.key("right");
  expect(host.focused()?.label).toBe("a 0.3");
  setEntry("b");
  await tick();
  host.focus(firstOf(host, roots.b!));
  host.key("right");
  setEntry("a");
  await tick();
  expect(host.focused()?.label).toBe("a 0.3");
});

test("a focus given in the update that changes the entry is not taken for one kept from before", async () => {
  for (const name of ["here", "there", "there 28"]) forgetFocus(name);
  const [entry, setEntry] = createSignal("here", { ownedWrite: true });
  let frame: HostNode | undefined;
  const items: HostNode[] = [];
  function App() {
    const focus = useFocus();
    useFocusMemory(() => frame, entry);
    // A screen that puts the focus in its menu and completes its own address as it is shown.
    createEffect(entry, (name) => {
      if (name !== "there") return;
      focus(items[0]!);
      setEntry("there 28");
    });
    return (
      <Box ref={(n: HostNode) => (frame = n)}>
        <List>
          {["menu", "content"].map((label, i) => (
            <Focusable label={label} width={100} height={100} ref={(n: HostNode) => (items[i] = n)} />
          ))}
        </List>
      </Box>
    );
  }
  // A browser's window: the memory guards a focus it gave back until a key or a click.
  const listeners = { addEventListener: () => {}, removeEventListener: () => {} };
  const had = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = listeners;
  try {
    const { host } = await mount(() => <App />);
    await tick();
    host.focus(items[1]! as never);
    await tick();
    setEntry("there");
    await tick();
    expect(host.focused()?.label).toBe("menu");
    // Its content takes the focus later, with no key pressed.
    host.focus(items[1]! as never);
    await tick();
    expect(host.focused()?.label).toBe("content");
  } finally {
    (globalThis as { window?: unknown }).window = had;
  }
});

// A grid's rows follow one `column` (the app sets their `selected`): Left and Right in one row move them
// all, with no focus or scroll in the others. Coming back must not put an older column back in them.
test("lists whose selected the app sets keep the app's index when a screen is shown again", async () => {
  forgetFocus("a");
  forgetFocus("b");
  const [entry, setEntry] = createSignal("a");
  // Kept with the screen's state, as a page kept behind another keeps it.
  const [column, setColumn] = createSignal(0);
  let frame: HostNode | undefined;
  function Grid(props: { name: string }) {
    return (
      <List orientation="vertical" width={800} height={250}>
        {[0, 1].map((row) => (
          <List width={800} height={100} selected={column()} onSelectedChange={setColumn}>
            {Array.from({ length: 6 }, (_, i) => (
              <Focusable label={`${props.name} ${row}.${i}`} width={100} height={100} autofocus={row === 0 && i === 0} />
            ))}
          </List>
        ))}
      </List>
    );
  }
  function App() {
    useFocusMemory(() => frame, entry);
    return (
      <Box width={800} height={600} ref={(n: HostNode) => (frame = n)}>
        <Show when={entry()} keyed>
          {(name) => <Grid name={name} />}
        </Show>
      </Box>
    );
  }
  const { host } = await mount(() => <App />);
  await tick();
  host.key("right");
  host.key("right");
  host.key("down");
  await tick();
  expect(host.focused()?.label).toBe("a 1.2");
  host.key("right");
  await tick();
  expect(host.focused()?.label).toBe("a 1.3");
  setEntry("b");
  await tick();
  setEntry("a");
  await tick();
  expect(host.focused()?.label).toBe("a 1.3");
  host.key("up");
  expect(host.focused()?.label).toBe("a 0.3");
});

test("a restore ends when the focus is not taken, and when something moves a list back each time", async () => {
  forgetFocus("a");
  forgetFocus("b");
  const [entry, setEntry] = createSignal("a");
  let frame: HostNode | undefined;
  let lists: HostNode[] = [];
  let refuses = false;
  let given = 0;
  let placed = 0;
  const App = () => {
    const host = useHost();
    const { focus, restoreList } = host;
    // Breaks off what would never give the page back.
    const count = (n: number) => {
      if (n > 1000) throw new Error("the restore goes on without end");
    };
    host.focus = (node, o) => {
      count(++given);
      if (!refuses) focus.call(host, node, o);
    };
    host.restoreList = (node, state) => {
      count(++placed);
      const done = restoreList!(node, state);
      // The page list never stays where it is put.
      if (refuses && node === lists[0]) restoreList!(node, { offset: placed % 2 ? 60 : 10 });
      return done;
    };
    useFocusMemory(() => frame, entry);
    return (
      <Box width={800} height={600} ref={(n: HostNode) => (frame = n)}>
        <Show when={entry()} keyed>
          {(name) => <Screen name={name} onLists={(l) => (lists = l)} />}
        </Show>
      </Box>
    );
  };
  const { host } = await mount(() => <App />);
  await tick();
  host.key("down");
  host.key("down");
  for (let i = 0; i < 8; i++) host.key("right");
  await tick();
  setEntry("b");
  await tick();
  refuses = true;
  given = placed = 0;
  setEntry("a");
  for (let i = 0; i < 40; i++) await tick();
  expect(placed).toBeGreaterThan(0);
  expect(given).toBeGreaterThan(0);
  expect(given).toBeLessThan(60);
  expect(placed).toBeLessThan(200);
});
