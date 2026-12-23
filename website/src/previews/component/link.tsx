// Live versions of the examples on docs/component/link.
import { createSignal } from "solid-js";
import { Box, Link, LinkProvider, List, Text, useTheme } from "@tv-ui/component";
import { linkMenu } from "@tv-ui/component/link/menu";
import { LinkStatus } from "@tv-ui/component/link/status";

const docs = (path: string) => `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}${path}`;

/** Where a link inside the docs would go: shown, not followed, so the preview stays on the page. */
function Opened(props: { href: string; hint?: string }) {
  const theme = useTheme();
  return (
    <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.href ? `Opened ${props.href}` : (props.hint ?? "OK or a click opens a link")}
    </Text>
  );
}

export const usage = () => {
  const [opened, setOpened] = createSignal("");
  return (
    <LinkProvider navigate={setOpened}>
      <Box direction="column" gap={24}>
        <List autofocus gap={32}>
          <Link href={docs("components/tag")}>Tag</Link>
          <Link href={docs("components/menu")}>Menu</Link>
          <Link href={docs("components/list")}>List</Link>
        </List>
        <Opened href={opened()} />
      </Box>
    </LinkProvider>
  );
};

export const sizes = () => (
  <LinkProvider navigate={() => {}}>
    <List autofocus gap={32} align="center">
      <Link href={docs("components/link")} size="sm">
        Small
      </Link>
      <Link href={docs("components/link")}>Medium</Link>
      <Link href={docs("components/link")} size="lg">
        Large
      </Link>
      <Link href={docs("components/link")} underline={false}>
        No line
      </Link>
    </List>
  </LinkProvider>
);

export const text = () => {
  const theme = useTheme();
  const [opened, setOpened] = createSignal("");
  return (
    <LinkProvider navigate={setOpened}>
      <Box direction="column" gap={theme.spacing.sm} align="start">
        <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
          The text above starts on the same edge as the link below.
        </Text>
        <Link autofocus size="sm" href={docs("components/link")}>
          Read about links
        </Link>
        <Opened href={opened()} />
      </Box>
    </LinkProvider>
  );
};

export const menu = () => {
  const [opened, setOpened] = createSignal("");
  const [saved, setSaved] = createSignal(false);
  return (
    <LinkProvider navigate={setOpened}>
      <Box direction="column" gap={24}>
        <Link
          autofocus
          href={docs("components/menu")}
          menu={linkMenu({ items: () => [{ label: saved() ? "Remove from My List" : "Add to My List", onSelect: () => setSaved((s) => !s) }] })}
        >
          Menu docs
        </Link>
        <Opened href={opened()} hint={saved() ? "In My List" : "Right click, hold OK or press the Menu key"} />
      </Box>
    </LinkProvider>
  );
};

export const status = () => (
  <Box width={1920} height={1080}>
    <List autofocus gap={32} x={64} y={64}>
      <Link href={docs("components/tag")} onPress={() => true}>
        Tag
      </Link>
      <Link href={docs("components/menu")} onPress={() => true}>
        Menu
      </Link>
    </List>
    <LinkStatus />
  </Box>
);
