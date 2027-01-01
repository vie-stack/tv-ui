// The walk itself (`@tv-ui/app/focus-test`): it finds a planted fault of each kind, and the kit's own parts on one
// page, in every state, size and language, keep the rules whatever happens meanwhile.
import { For, Show, createSignal, runWithOwner, type Element } from "solid-js";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { Box, Button, Dialog, Focusable, Input, List, RadioGroup, Select, Sheet, Switch, Tabs, Text, darkTheme, lightTheme } from "@tv-ui/component";
import type { HostNode } from "@tv-ui/base";
import { narrowTheme } from "@tv-ui/core";
import { liveTheme } from "@tv-ui/component/theme/live";
import { CardGrid } from "@tv-ui/block/grid";
import { NavLayout } from "@tv-ui/block/nav-layout";
import { ContentRail } from "@tv-ui/block/rail";
import { image } from "@tv-ui/adapter-viestack/image";
import { AppFrame } from "./frame";
import { focusFaults, page, testFocus, type FocusPageOptions, type FocusSetting, type FocusTestOptions } from "./focus-test";

const LONG = Number(process.env.FOCUS_WALKS ?? 0);

beforeAll(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"] }));
afterAll(() => void vi.useRealTimers());

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
/** A handler of a remote, a timer or a system: no owner. */
const free = (run: () => void) => runWithOwner(null, run);

describe("finds a planted fault", () => {
  const ring = { $focus: { border: { width: 4, color: "#ffffffff", offset: 0 } } } as const;
  const Key = (props: { label: string; x?: number; y?: number; width?: number; onPress?: () => void; onKeyDown?: (e: { key: string }) => boolean; plain?: boolean; children?: Element }) => (
    <Focusable {...props} width={props.width ?? 200} height={60} style={props.plain ? { color: "#333333ff" } : { color: "#333333ff", ...ring }}>
      {props.children}
    </Focusable>
  );
  const faults = async (ui: () => Element, options: FocusTestOptions = {}, stage: FocusPageOptions = {}) =>
    focusFaults(await testFocus({ page: page(() => <AppFrame>{ui()}</AppFrame>, { wait, ...stage }) }, { steps: 0, ...options }));

  test("none on a sound page", async () => {
    const two = () => (
      <List orientation="vertical" gap={20} x={100} y={100}>
        <Key label="one" />
        <Key label="two" />
      </List>
    );
    expect(await faults(two, { steps: 60 })).toBe("");
    // An exception that nothing needs is told too.
    expect(await faults(two, { exceptions: [{ rule: 3, reason: "for nothing" }] })).toBe("an exception that nothing needs: for nothing");
  });
  test("a page that did not come up, with nothing to focus", async () => {
    expect(await faults(() => <Box width={100} height={100} />)).toMatch(/nothing on the page takes the focus/);
  });
  test("a focus that shows nothing of it, and one under something else (rule 1)", async () => {
    let taken = false;
    const plain = () => (
      <Box width={1920} height={1080}>
        <Key label="name" plain x={100} y={100} />
        <Key label="field" x={100} y={200} />
        <Key label="other" x={100} y={300} />
      </Box>
    );
    // For a finger alone, it is no stop; what gives it the focus all the same is told.
    expect(await faults(plain, { steps: 40 })).toBe("");
    const given = await faults(plain, {
      steps: 40,
      events: {
        give: (stage) => {
          if (taken) return;
          taken = true;
          const find = (n: HostNode): HostNode | undefined => (stage.read(n).label === "name" ? n : stage.host.childNodes!(n).map(find).find(Boolean));
          stage.host.focus(find(stage.app())!);
        },
      },
    });
    expect(given).toMatch(/rule 1: what has the focus shows nothing/);
    const covered = await faults(() => (
      <Box width={1920} height={1080}>
        <Key label="under" x={100} y={100} />
        <Box x={50} y={50} width={400} height={200} color="#000000ff" />
      </Box>
    ));
    expect(covered).toMatch(/rule 1: something lies over it/);
  });
  test("a layer that lets the focus go behind it (rule 2)", async () => {
    let steal = () => {};
    const report = await faults(
      () => {
        const [open, setOpen] = createSignal(true);
        let behind: HostNode | undefined;
        void setOpen;
        steal = () => behind && hostFocus?.(behind);
        return (
          <Box width={1920} height={1080}>
            <Focusable ref={(n) => void (behind = n)} label="behind" x={100} y={100} width={200} height={60} style={ring} />
            <Dialog open={open()} title="On top" animated={false}>
              <Button>OK</Button>
            </Dialog>
          </Box>
        );
      },
      { graph: false, steps: 40, events: { steal: () => steal() } },
      {
        // A host whose layers do not hold the focus, as before.
        add: [(host) => ((hostFocus = host.focus), (host.layerOf = undefined), host)],
      },
    );
    expect(report).toMatch(/rule 2: the focus is behind the layer on top/);
  });
  let hostFocus: ((node: HostNode) => void) | undefined;
  test("an arrow that stays, or leads elsewhere (rule 3), and no way back (rules 4 and 5)", async () => {
    // Its own handler keeps Right, with something on that side.
    const kept = await faults(() => (
      <List x={100} y={100} gap={20}>
        <Key label="one" onKeyDown={(e) => e.key === "ArrowRight"} />
        <Key label="two" />
      </List>
    ));
    expect(kept).toMatch(/rule 3: ArrowRight stays, with “two” on that side/);
    expect(kept).toMatch(/rule 5: out of reach: “two”/);
    const lost = await faults(() => (
      <List x={100} y={100} gap={20}>
        <Key label="one" />
        <Key label="two" onKeyDown={(e) => e.key === "ArrowLeft"} />
      </List>
    ));
    expect(lost).toMatch(/rule 5: no way back from: “two”/);
    // Without the drawn arrows (the lists' own alone), a button beside a column is out of reach.
    const beside = () => (
      <Box width={1920} height={1080}>
        <List orientation="vertical" x={100} y={100} gap={20}>
          <Key label="one" />
          <Key label="two" />
        </List>
        <Key label="aside" x={900} y={100} />
      </Box>
    );
    expect(await faults(beside)).toBe("");
    expect(await faults(beside, {}, { off: ["arrows"] })).toMatch(/rule 5: out of reach: “aside”/);
  });
  test("a control cut by what clips it (rule 6)", async () => {
    const cut = await faults(() => (
      <Box x={100} y={100} width={150} height={60} clip>
        <Key label="one" width={200} />
        <Key label="two" x={-40} y={0} width={100} />
      </Box>
    ));
    expect(cut).toMatch(/rule 6: it does not show whole/);
    // A row that reaches past both sides of a list that scrolls the other way is cut there too.
    const wide = await faults(() => (
      <Box x={100} y={100} width={300} height={200} clip>
        <List orientation="vertical" gap={20} width={300}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Key label={`row ${i}`} x={-20} width={340} />
          ))}
        </List>
      </Box>
    ));
    expect(wide).toMatch(/rule 6: it does not show whole: 76,\d+ 348x/);
  });
  test("what the focus was on goes and it lands far away (rule 8)", async () => {
    let drop = () => {};
    const far = await faults(
      () => {
        const [rows, setRows] = createSignal([0, 1, 2, 3, 4, 5, 6, 7]);
        drop = () => {
          free(() => setRows((r) => (r.length > 6 ? r.filter((n) => n < 5) : [0, 1, 2, 3, 4, 5, 6, 7])));
          // An app that sends the focus to its first row by hand.
          setTimeout(() => hostFocus?.(first), 300);
        };
        let first: never;
        return (
          <List orientation="vertical" gap={20} x={100} y={40}>
            <For each={rows()}>{(n) => <Focusable ref={(node) => void (n === 0 && (first = node as never))} label={`row ${n}`} width={300} height={60} style={ring} />}</For>
          </List>
        );
      },
      { graph: false, steps: 200, events: { "a row goes": () => drop() } },
      { add: [(host) => ((hostFocus = host.focus), host)] },
    );
    expect(far).toMatch(/rule 8: a row goes left the focus \d+ pixels away, on “row 0”/);
  });
  test("a fault tells its seed, and the seed gives it again", async () => {
    const walk = () => faults(() => <Key label="one" plain x={100} y={100} />, { graph: false, steps: 5, seed: 41 });
    const first = await walk();
    expect(first).toContain("seed 41");
    expect(await walk()).toBe(first);
  });
});

const WORDS = {
  en: { home: "Home", films: "Films", play: "Play", more: "More like this", empty: "Nothing here yet", close: "Close", sure: "Are you sure?", yes: "Yes", name: "Name", quality: "Quality", sound: "Sound" },
  // Longer words, as another language has.
  de: { home: "Startseite und Neuigkeiten", films: "Spielfilme und Kurzfilme", play: "Wiedergabe von vorne beginnen", more: "Weitere Vorschläge für deinen Abend", empty: "Hier ist noch nichts zu sehen", close: "Fenster schließen", sure: "Bist du dir wirklich ganz sicher?", yes: "Ja, unbedingt", name: "Vollständiger Name", quality: "Wiedergabequalität", sound: "Lautstärke der Bedienung" },
} as const;
type Word = keyof (typeof WORDS)["en"];

/** A page of an app: a menu, buttons, chips, rails and a grid, a dialog with a form and one over it, a drawer. */
function app(position: "top" | "left", open?: "form" | "drawer") {
  const [lang, setLang] = createSignal<keyof typeof WORDS>("en");
  const [light, setLight] = createSignal(false);
  const [size, setSize] = createSignal(1920);
  const [count, setCount] = createSignal(7);
  const [off, setOff] = createSignal(false);
  const [version, setVersion] = createSignal(0);
  const [made, setMade] = createSignal(true);
  const [form, setForm] = createSignal(false);
  const [sure, setSure] = createSignal(false);
  const [drawer, setDrawer] = createSignal(false);
  const [tab, setTab] = createSignal("a");
  // Made again behind the user's back, the page asks for no focus: the frame gives it to what stands where it was.
  let again = false;
  const t = (word: Word) => WORDS[lang()][word];
  const theme = liveTheme(() => (size() < 1200 ? narrowTheme(light() ? lightTheme : darkTheme, size()) : light() ? lightTheme : darkTheme));
  const items = (of: number, name: string) =>
    Array.from({ length: of }, (_, i) => ({ id: `${name}${i}`, title: `${name} ${i}${i % 3 ? "" : ", a title so long that no card can show the whole of it"} ${version()}`, image: `${name}${i}.png` }));
  const ui = (setting: FocusSetting): Element => {
    again = false;
    free(() => {
      setLang((setting.lang as keyof typeof WORDS) ?? "en");
      setLight(setting.theme === "light");
      setSize(setting.width);
      setCount(7);
      setOff(false);
      setMade(true);
      setForm(open === "form");
      setDrawer(open === "drawer");
      setSure(false);
      setTab("a");
    });
    const inset = () => Math.min(64, size() / 30);
    const wide = () => size() - 2 * inset() - (position === "left" ? 340 : 0);
    return (
      <AppFrame theme={theme} onBack={() => false}>
        <Show when={made()}>
          <NavLayout position={position} active="home" items={[{ id: "home", label: t("home") }, { id: "films", label: t("films") }]}>
            <List x={inset()} gap={24}>
              <Button autofocus={!again} disabled={off()} onPress={() => free(() => setForm(true))}>
                {t("play")}
              </Button>
              <Button onPress={() => free(() => setDrawer(true))}>{t("more")}</Button>
            </List>
            <Tabs x={inset()} variant="chip" value={tab()} onValueChange={(v: string) => free(() => setTab(v))} items={["a", "b", "c"].map((value) => ({ value, label: `${t("films")} ${value}`, disabled: off() && value === "b" }))} />
            <ContentRail x={inset()} title={t("more")} items={items(count(), "Rail")} onSelect={() => {}} />
            <Show when={count() > 2}>
              <ContentRail x={inset()} title={t("films")} items={items(1, "Only")} />
            </Show>
            <CardGrid x={inset()} title={t("films")} width={wide()} items={items(tab() === "a" ? count() * 3 : 2, tab())} />
          </NavLayout>
        </Show>
        <Dialog open={form()} onOpenChange={(v) => free(() => setForm(v))} title={t("name")} footer={<Button onPress={() => free(() => setSure(true))}>{t("close")}</Button>}>
          <List orientation="vertical" gap={16}>
            <Input label={t("name")} width={500} />
            <Select label={t("quality")} width={500} defaultValue="1" items={["1", "2", "3"].map((value) => ({ value, label: `${t("quality")} ${value}`, disabled: off() && value === "2" }))} />
            <Switch label={t("sound")} disabled={off()} />
            <RadioGroup defaultValue="x" options={["x", "y"].map((value) => ({ value, label: `${t("sound")} ${value}` }))} />
          </List>
        </Dialog>
        <Dialog open={sure()} onOpenChange={(v) => free(() => setSure(v))} title={t("sure")}>
          <List gap={16}>
            <Button onPress={() => free(() => (setSure(false), setForm(false)))}>{t("yes")}</Button>
            <Button disabled={off()} onPress={() => free(() => setSure(false))}>
              {t("close")}
            </Button>
          </List>
        </Dialog>
        <Sheet open={drawer()} onOpenChange={(v) => free(() => setDrawer(v))} side="right" title={t("more")}>
          <List orientation="vertical" gap={12}>
            <For each={items(count(), "Row")} keyed={(item) => item.id}>
              {(item) => <Button>{item().title.slice(0, 12)}</Button>}
            </For>
            <Text>{t("empty")}</Text>
          </List>
        </Sheet>
      </AppFrame>
    );
  };
  const events = {
    "another language": () => free(() => setLang((l) => (l === "en" ? "de" : "en"))),
    "another theme": () => free(() => setLight((l) => !l)),
    "fewer or more items": () => free(() => setCount((n) => ({ 7: 3, 3: 1, 1: 0, 0: 40, 40: 7 })[n]!)),
    "the same items, fetched again": () => free(() => setVersion((v) => v + 1)),
    "some of it disabled, or on again": () => free(() => setOff((v) => !v)),
    "the page behind made again": async () => {
      again = true;
      free(() => setMade(false));
      await wait(30);
      free(() => setMade(true));
    },
    "a dialog by itself": () => free(() => setSure(true)),
    "every layer closed by the app": () => free(() => (setSure(false), setForm(false), setDrawer(false))),
  };
  return { ui: page(ui, { wait, add: [image] }), events };
}

const SIZES = [
  { width: 1920, height: 1080 },
  { width: 1280, height: 720 },
  { width: 960, height: 540 },
];

describe("the kit's parts on one page keep the focus rules", () => {
  const settings: FocusSetting[] = LONG ? SIZES.flatMap((s) => (["en", "de"] as const).flatMap((lang) => ["dark", "light"].map((theme) => ({ ...s, lang, theme })))) : [SIZES[0]!, { ...SIZES[2]!, lang: "de", theme: "light" }];
  for (const position of ["top", "left"] as const)
    for (const open of [undefined, "form", "drawer"] as const)
      test(
        `the menu ${position === "top" ? "at the top" : "on the left"}${open ? `, its ${open} open` : ""}`,
        async () => {
          const { ui, events } = app(position, open);
          const report = await testFocus({ [`${position} ${open ?? "page"}`]: ui }, { settings, events, steps: LONG || 24, seed: Number(process.env.FOCUS_SEED ?? 1), most: LONG ? 120 : 20 });
          expect(report.stops).toBeGreaterThan(10);
          expect(focusFaults(report)).toBe("");
        },
        LONG ? 900_000 : 60_000,
      );
});
