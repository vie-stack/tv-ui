import { expect, test } from "vitest";
import { flush } from "solid-js";
import { focusFill } from "@tv-ui/core";
import { mount } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme, lightTheme } from "../theme";
import { Button } from "../button";
import { ContextMenu } from ".";

test.each([
  ["dark", darkTheme],
  ["light", lightTheme],
])("the menu takes the %s theme's look, and its focused entry the focus fill", async (_name, theme) => {
  const { host } = await mount(() => (
    <ThemeProvider theme={theme}>
      <Button autofocus>Play</Button>
      <ContextMenu items={() => [{ label: "Reload" }]} />
    </ThemeProvider>
  ));
  host.rightClick(500, 400);
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
  const menu = [...host.overlays[1]!.walk()];
  expect(menu.some((n) => n.props.color === theme.colors.surface && n.props.radius === theme.radius.lg)).toBe(true);
  expect(host.focused()?.props.style.color).toBe(focusFill(theme).fill);
});
