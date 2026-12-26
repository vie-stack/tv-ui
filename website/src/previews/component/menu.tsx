// Live versions of the examples on docs/component/menu.
import { createSignal, onSettled } from "solid-js";
import { Button, List, Menu, MenuButton, Text, createMenuTrigger, useTheme, type MenuEntry } from "@tv-ui/component";
import { plus, x } from "@tv-ui/component/icons";

/** A MenuButton whose menu is open as the page loads, so the example shows it. */
function Opened(props: { items: readonly MenuEntry[]; label: string }) {
  const menu = createMenuTrigger();
  onSettled(() => menu.show());
  return (
    <>
      <Button autofocus variant="secondary" {...menu.button}>
        {props.label}
      </Button>
      <Menu items={props.items} {...menu.menu} label={props.label} />
    </>
  );
}

export const usage = () => {
  const theme = useTheme();
  const [last, setLast] = createSignal("Press OK on More");
  return (
    <List orientation="vertical" gap={32}>
      <MenuButton
        autofocus
        variant="secondary"
        items={[
          { label: "Play from the start", onSelect: () => setLast("Play from the start") },
          { label: "Add to my list", onSelect: () => setLast("Added to my list") },
          { label: "Rate", hint: "4 of 5", onSelect: () => setLast("Rated") },
          { type: "separator" },
          { label: "Not interested", destructive: true, onSelect: () => setLast("Removed") },
        ]}
      >
        More
      </MenuButton>
      <Text fontFamily={theme.typography.fontFamily} fontSize={30} color={theme.colors.mutedForeground}>{last()}</Text>
    </List>
  );
};

export const open = () => (
  <Opened
    label="Options"
    items={[
      { label: "Play from the start" },
      { label: "Add to my list", icon: plus },
      { label: "Download", description: "1.2 GB in HD" },
      { type: "separator" },
      { label: "Not interested", icon: x, destructive: true },
    ]}
  />
);

export const checkable = () => {
  const [subtitles, setSubtitles] = createSignal(true);
  const [description, setDescription] = createSignal(false);
  const [speed, setSpeed] = createSignal("1×");
  return (
    <Opened
      label="Playback"
      items={[
        { type: "checkbox", label: "Subtitles", checked: subtitles(), onCheckedChange: setSubtitles },
        { type: "checkbox", label: "Audio description", checked: description(), onCheckedChange: setDescription },
        { type: "separator" },
        { type: "label", label: "Speed" },
        ...["0.5×", "1×", "1.5×", "2×"].map((s) => ({ type: "radio" as const, label: s, checked: speed() === s, onSelect: () => setSpeed(s) })),
      ]}
    />
  );
};

export const submenus = () => {
  const [audio, setAudio] = createSignal("English");
  const [quality, setQuality] = createSignal("Auto");
  return (
    <Opened
      label="Settings"
      items={[
        {
          type: "submenu",
          label: "Audio",
          hint: audio(),
          items: ["English", "Spanish", "Japanese"].map((a) => ({ type: "radio" as const, label: a, checked: audio() === a, onSelect: () => setAudio(a) })),
        },
        {
          type: "submenu",
          label: "Quality",
          hint: quality(),
          items: ["Auto", "4K", "1080p", "720p"].map((q) => ({ type: "radio" as const, label: q, checked: quality() === q, onSelect: () => setQuality(q) })),
        },
        { label: "Report a problem" },
      ]}
    />
  );
};

function Poster(props: { title: string; autofocus?: boolean; onChoose: (text: string) => void }) {
  const menu = createMenuTrigger();
  return (
    <>
      <Button autofocus={props.autofocus} variant="secondary" width={260} height={360} {...menu.context(() => props.onChoose(`Playing ${props.title}`))}>
        {props.title}
      </Button>
      <Menu
        {...menu.menu}
        label={props.title}
        items={[
          { label: "Play", onSelect: () => props.onChoose(`Playing ${props.title}`) },
          { label: "Details", onSelect: () => props.onChoose(`Details of ${props.title}`) },
          { label: "Remove from row", destructive: true, onSelect: () => props.onChoose(`${props.title} removed`) },
        ]}
      />
    </>
  );
}

export const contextMenu = () => {
  const theme = useTheme();
  const [last, setLast] = createSignal("Right-click, long-press, or press the Menu key on a poster");
  return (
    <List orientation="vertical" gap={32}>
      <List>
        {["Dune", "Arrival", "Heat", "Alien"].map((title, i) => (
          <Poster title={title} autofocus={i === 0} onChoose={setLast} />
        ))}
      </List>
      <Text fontFamily={theme.typography.fontFamily} fontSize={30} color={theme.colors.mutedForeground}>{last()}</Text>
    </List>
  );
};

export const scrolling = () => (
  <MenuButton
    autofocus
    variant="secondary"
    maxHeight={480}
    items={["Afrikaans", "Arabic", "Chinese", "Czech", "Danish", "Dutch", "English", "Finnish", "French", "German", "Greek", "Hindi", "Italian", "Japanese", "Korean", "Polish", "Spanish", "Swedish", "Turkish"].map(
      (label) => ({ label }),
    )}
  >
    Language
  </MenuButton>
);

export const placement = () => (
  <List gap={48}>
    <MenuButton autofocus variant="secondary" placement="bottom-start" items={[{ label: "Below, start" }, { label: "Second" }]}>
      Below
    </MenuButton>
    <MenuButton variant="secondary" placement="right-start" items={[{ label: "On the right" }, { label: "Second" }]}>
      Right
    </MenuButton>
    <MenuButton variant="secondary" placement="top-end" items={[{ label: "Above, end" }, { label: "Second" }]}>
      Above
    </MenuButton>
  </List>
);
