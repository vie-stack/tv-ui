import { expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { avatarColors } from "@tv-ui/core";
import { mount } from "@tv-ui/adapter-test";
import { Text } from "../host";
import { Avatar, AvatarGroup } from "./Avatar";

test("initials on a color from the name, until the picture loads", async () => {
  const { root, host } = await mount(() => <Avatar name="Ada Lovelace" src="ada.jpg" size={120} />);
  const colors = avatarColors("Ada Lovelace");
  expect(root.get("width")).toBe(120);
  expect(root.get("radius")).toBe(60);
  expect(root.get("color")).toBe(colors.background);
  const text = root.find((n) => n.kind === "text")!;
  expect(text.text).toBe("AL");
  expect(text.props.color).toBe(colors.foreground);
  expect(text.props.fontSize).toBe(48);
  expect(host.images[0]!.props.radius).toBe(60);
  host.images[0]!.load();
  expect(root.find((n) => n.kind === "text")).toBeUndefined();
});

test("a failed picture keeps the initials; no name shows the placeholder; light scheme", async () => {
  const { root, host } = await mount(() => <Avatar name="Grace" src="x.jpg" scheme="light" />);
  host.images[0]!.fail();
  expect(root.find((n) => n.kind === "text")!.text).toBe("G");
  expect(root.get("color")).toBe(avatarColors("Grace", false).background);
  const { root: anon } = await mount(() => <Avatar placeholder={<Text>?</Text>} radius={16} />);
  expect(anon.find((n) => n.kind === "text")!.text).toBe("?");
  expect(anon.get("radius")).toBe(16);
});

test("a group overlaps its avatars and counts the rest", async () => {
  const items = [{ name: "Ada" }, { name: "Grace" }, { name: "Alan" }, { name: "Linus" }, { name: "Barbara" }];
  const { root } = await mount(() => <AvatarGroup items={items} limit={3} size={80} overlap={20} ring={{ width: 4, color: "#000000ff" }} />);
  const slots = root.children;
  expect(slots).toHaveLength(4);
  expect(slots.map((s) => s.get("x"))).toEqual([-4, 56, 116, 176]);
  expect(root.get("width")).toBe(3 * 60 + 80);
  expect(slots[3]!.find((n) => n.kind === "text")!.text).toBe("+2");
  expect(slots[0]!.get("color")).toBe("#000000ff");
});

test("an avatar given no picture any more shows its initials again", async () => {
  const [src, setSrc] = createSignal<string | undefined>("ada.jpg");
  const { root, host } = await mount(() => <Avatar name="Ada Lovelace" src={src()} />);
  host.images[0]!.load();
  flush();
  expect(root.find((n) => n.kind === "text")).toBeUndefined();
  setSrc(undefined);
  flush();
  expect(root.find((n) => n.kind === "text")!.text).toBe("AL");
});
