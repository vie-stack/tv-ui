import { createSignal, flush, type Element } from "solid-js";
import { expect, test } from "vitest";
import { mount, TestNode } from "@tv-ui/adapter-test";
import { Alert, Box, Button, Checkbox, Collapsible, Dialog, Empty, Input, List, RadioGroup, Select, Sidebar, Stepper, Switch, Tabs, Text, TreeView } from "@tv-ui/component";
import { ContentRail } from "./rail";
import { NavLayout } from "./nav-layout";
import { SettingsList } from "./settings-list";

// The same screens in two languages, the way an app gives the kit its text: `t()` read where it draws,
// new item objects with the same values. A switch must change every text in place and make nothing
// that holds state again (owner rule 14).
const WORDS = {
  en: { play: "Play", fps: "Show FPS", subs: "Subtitles", dark: "Dark", light: "Light", info: "Info", cast: "Cast", search: "Search", audio: "Audio", english: "English", library: "Library", downloads: "Downloads", root: "Root", leaf: "Leaf", one: "One", two: "Two", empty: "Nothing here", retry: "Try again", offline: "Offline", more: "More", inside: "Inside", settings: "Settings", close: "Close", popular: "Popular", autoplay: "Autoplay", home: "Home" },
  vi: { play: "Phát", fps: "Hiện FPS", subs: "Phụ đề", dark: "Tối", light: "Sáng", info: "Thông tin", cast: "Diễn viên", search: "Tìm", audio: "Âm thanh", english: "Tiếng Anh", library: "Thư viện", downloads: "Tải về", root: "Gốc", leaf: "Lá", one: "Một", two: "Hai", empty: "Không có gì", retry: "Thử lại", offline: "Ngoại tuyến", more: "Thêm", inside: "Bên trong", settings: "Cài đặt", close: "Đóng", popular: "Phổ biến", autoplay: "Tự phát", home: "Trang chủ" },
} as const;
type Lang = keyof typeof WORDS;

const items = [1, 2, 3].map((i) => ({ id: `m${i}`, title: `Movie ${i}`, image: `m${i}.png` }));

function Gallery(props: { t: (key: keyof (typeof WORDS)["en"]) => string }): Element {
  const t = props.t;
  return (
    <Box>
      <NavLayout position="left" items={[{ id: "home", label: t("home") }, { id: "search", label: t("search") }]} active="home">
        <List orientation="vertical">
          <Button autofocus>{t("play")}</Button>
          <Switch label={t("fps")} />
          <Checkbox label={t("subs")} />
          <RadioGroup value="dark" options={[{ value: "dark", label: t("dark") }, { value: "light", label: t("light") }]} />
          <Tabs value="info" items={[{ value: "info", label: t("info") }, { value: "cast", label: t("cast") }]} />
          <Input label={t("search")} />
          <Select label={t("audio")} value="en" items={[{ value: "en", label: t("english") }]} />
          <Sidebar items={[{ value: "a", label: t("library") }, { value: "b", label: t("downloads") }]} />
          <TreeView items={[{ value: "a", label: t("root"), items: [{ value: "b", label: t("leaf") }] }]} />
          <Stepper steps={[{ label: t("one") }, { label: t("two") }]} current={1} />
          <Alert title={t("offline")} />
          <Empty title={t("empty")} actions={[{ label: t("retry"), onPress: () => {} }]} />
          <Collapsible title={t("more")}>
            <Text>{t("inside")}</Text>
          </Collapsible>
          <ContentRail title={t("popular")} items={items} />
          <SettingsList items={[{ id: "a", label: t("autoplay"), kind: "toggle", value: true, onChange: () => {} }]} />
        </List>
      </NavLayout>
      <Dialog open animated={false} title={t("settings")}>
        <Button>{t("close")}</Button>
      </Dialog>
    </Box>
  );
}

/** Every text and label, in tree order. */
function words(roots: TestNode[]): string[] {
  const out: string[] = [];
  const visit = (node: TestNode, at: string): void => {
    if (node.text) out.push(`${at}=${node.text}`);
    if (typeof node.props.label === "string") out.push(`${at}:${node.props.label}`);
    node.children.forEach((child, i) => visit(child, `${at}/${i}`));
  };
  roots.forEach((root, i) => visit(root, `${i}`));
  return out;
}

function nodes(roots: TestNode[]): TestNode[] {
  const out: TestNode[] = [];
  const visit = (node: TestNode) => (out.push(node), node.children.forEach(visit));
  roots.forEach(visit);
  return out;
}

const all = (app: { roots: TestNode[]; host: { overlays: TestNode[] } }) => [...app.roots, ...app.host.overlays];

async function settle() {
  flush();
  await new Promise((r) => setTimeout(r, 30));
  flush();
}

test("a language switch changes every text in place, as a fresh mount in the new language draws it, and keeps the focus and every stateful node", async () => {
  const fresh = await mount(() => <Gallery t={(key) => WORDS.vi[key]} />);
  await settle();
  const expected = words(all(fresh));
  fresh.dispose();

  const [lang, setLang] = createSignal<Lang>("en", { ownedWrite: true });
  const app = await mount(() => <Gallery t={(key) => WORDS[lang()][key]} />);
  await settle();
  const before = nodes(all(app));
  const focused = app.host.focused();
  expect(focused === null).toBe(false);

  setLang("vi");
  await settle();
  const after = nodes(all(app));
  expect(after.length).toBe(before.length);
  // Nothing that holds state is made again: no focusable, list, scope, overlay or picture. A box that
  // only draws (a step's mark around its text) and an icon may be, in the same frame.
  const leaf = (node: TestNode) => node.kind === "text" || node.kind === "box" || (node.kind === "image" && String(node.props.src).startsWith("data:"));
  const path = (n: TestNode | null | undefined): string => (n ? `${n.kind}${typeof n.props.label === "string" ? `(${n.props.label})` : ""} < ${path(n.parent as TestNode | null)}` : "");
  expect(after.filter((node, i) => node !== before[i] && !leaf(node)).map((node) => path(node).slice(0, 160))).toEqual([]);
  expect(app.host.focused() === focused).toBe(true);
  expect(words(all(app))).toEqual(expected);
  app.dispose();
});
