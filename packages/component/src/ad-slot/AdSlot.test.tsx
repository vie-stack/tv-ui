import { expect, test } from "vitest";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { darkTheme, ThemeProvider } from "..";
import { AdSlot, testAdProvider } from ".";

test("the styled slot is a surface box of its size with its caption while no ad shows, and the outer ring when focusable", async () => {
  const host = createTestHost();
  const { root } = await mount(
    () => (
      <ThemeProvider theme={darkTheme}>
        <AdSlot provider={testAdProvider()} enabled width={728} height={90} caption="Ad" focusable />
      </ThemeProvider>
    ),
    host,
  );
  const slot = root.find((n) => n.props.width === 728)!;
  expect(slot.props.height).toBe(90);
  expect(slot.get("color")).toBe(darkTheme.colors.surface);
  expect(root.find((n) => n.text === "Ad")).toBeTruthy();
  expect(slot.props.label).toBe("Advertisement");
  expect((slot.props.style as { $focus: { border: { width: number } } }).$focus.border.width).toBe(darkTheme.focus.ringWidth);
});
