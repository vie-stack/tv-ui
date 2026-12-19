// Live versions of the examples on docs/component/sheet.
import { createSignal } from "solid-js";
import { Box, Button, Checkbox, Input, List, Sheet, Switch, Text, ThemeProvider, useOverlay, useTheme } from "@tv-ui/component";
import { dragToClose } from "@tv-ui/component/dialog/drag";
import { Caption } from "../shared/overlays";

function Close(props: { children: string; variant?: "primary" | "secondary" }) {
  const sheet = useOverlay();
  return (
    <Button variant={props.variant ?? "secondary"} onPress={() => sheet.close()}>
      {props.children}
    </Button>
  );
}

export const usage = () => (
  <Sheet
    defaultOpen
    title="Playback settings"
    description="Applies to this TV only."
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Settings
      </Button>
    )}
  >
    <List orientation="vertical" gap={16}>
      <Switch label="Autoplay next episode" defaultPressed />
      <Switch label="Autoplay previews" />
      <Switch label="Skip intros" defaultPressed />
    </List>
  </Sheet>
);

export const placement = () => (
  <List gap={24} autofocus>
    {(["left", "right", "top", "bottom"] as const).map((side) => (
      <Sheet side={side} title={`From the ${side}`} trigger={(d) => <Button onPress={d.open}>{side}</Button>}>
        <Close variant="primary">Close</Close>
      </Sheet>
    ))}
  </List>
);

// The default sheet motion (slows into place, speeds off its edge) beside one slid evenly both ways.
export const motion = () => {
  const theme = useTheme();
  const slide = { duration: 300, easing: "ease-out" } as const;
  const even = { ...theme, motion: { ...theme.motion, sheet: { enter: slide, exit: slide } } };
  return (
    <List gap={24} autofocus>
      <Sheet side="left" title="Default motion" description="In over 300 ms, slowing down; out over 200 ms, speeding up." trigger={(d) => <Button onPress={d.open}>Default</Button>}>
        <Close variant="primary">Close</Close>
      </Sheet>
      <ThemeProvider theme={even}>
        <Sheet side="left" title="Even" description="300 ms ease-out both ways." trigger={(d) => <Button onPress={d.open}>Even</Button>}>
          <Close variant="primary">Close</Close>
        </Sheet>
      </ThemeProvider>
      <Sheet side="left" animated={false} title="None" trigger={(d) => <Button onPress={d.open}>None</Button>}>
        <Close variant="primary">Close</Close>
      </Sheet>
    </List>
  );
};

export const size = () => (
  <List gap={24} autofocus>
    <Sheet size={480} title="Narrow" trigger={(d) => <Button onPress={d.open}>480</Button>}>
      <Close variant="primary">Close</Close>
    </Sheet>
    <Sheet size={960} title="Wide" trigger={(d) => <Button onPress={d.open}>960</Button>}>
      <Close variant="primary">Close</Close>
    </Sheet>
    <Sheet side="bottom" size={280} title="Short" trigger={(d) => <Button onPress={d.open}>Bottom 280</Button>}>
      <Close variant="primary">Close</Close>
    </Sheet>
  </List>
);

export const filters = () => {
  const [summary, setSummary] = createSignal("All titles");
  const [genres, setGenres] = createSignal<string[]>([]);
  const toggle = (g: string, on: boolean) => setGenres((list) => (on ? [...list, g] : list.filter((x) => x !== g)));
  return (
    <Box direction="column" gap={24}>
      <Sheet
        title="Filter"
        trigger={(d) => (
          <Button autofocus onPress={d.open}>
            Filter
          </Button>
        )}
        footer={
          <>
            <Close>Cancel</Close>
            <Button onPress={() => setSummary(genres().length ? genres().join(", ") : "All titles")}>Apply</Button>
          </>
        }
      >
        <List orientation="vertical" gap={8}>
          {["Drama", "Comedy", "Documentary", "Kids"].map((g) => (
            <Checkbox label={g} onPressedChange={(on) => toggle(g, on)} />
          ))}
        </List>
      </Sheet>
      <Caption>{summary()}</Caption>
    </Box>
  );
};

export const navigation = () => {
  const [page, setPage] = createSignal("Home");
  function Item(props: { children: string }) {
    const sheet = useOverlay();
    return (
      <Button variant="ghost" width={480} onPress={() => (setPage(props.children), sheet.close())}>
        {props.children}
      </Button>
    );
  }
  return (
    <Box direction="column" gap={24}>
      <Sheet
        side="left"
        size={560}
        title="Menu"
        closeButton={false}
        trigger={(d) => (
          <Button autofocus onPress={d.open}>
            Menu
          </Button>
        )}
      >
        <List orientation="vertical" gap={8}>
          {["Home", "Movies", "Series", "My list", "Settings"].map((p) => (
            <Item>{p}</Item>
          ))}
        </List>
      </Sheet>
      <Caption>{`Page: ${page()}`}</Caption>
    </Box>
  );
};

export const help = () => {
  const theme = useTheme();
  return (
    <Sheet
      title="Remote control help"
      bodyHeight={720}
      trigger={(d) => (
        <Button autofocus onPress={d.open}>
          Help
        </Button>
      )}
    >
      <Box direction="column" gap={24}>
        {[
          ["OK", "Plays or opens what has the focus."],
          ["Back", "Closes this panel, then goes back a screen."],
          ["Arrows", "Move the focus between items."],
          ["Play / Pause", "Pause and resume playback, anywhere."],
          ["Rewind / Forward", "Skip back or ahead 10 seconds."],
          ["Menu", "Opens the audio and subtitle options."],
          ["Home", "Leaves the app; it keeps your place."],
          ["Mic", "Search by voice, where the remote has one."],
        ].map(([key, text]) => (
          <Box direction="column" gap={4}>
            <Text fontSize={theme.typography.md.fontSize} color={theme.colors.surfaceForeground}>
              {key!}
            </Text>
            <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground} width={540}>
              {text!}
            </Text>
          </Box>
        ))}
      </Box>
    </Sheet>
  );
};

export const form = () => (
  <Sheet
    side="right"
    size={760}
    title="Add a profile"
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Add profile
      </Button>
    )}
    footer={
      <>
        <Close>Cancel</Close>
        <Close variant="primary">Add</Close>
      </>
    }
  >
    <List orientation="vertical" gap={24}>
      <Input label="Name" placeholder="Who is watching?" width={680} />
      <Switch label="Kids profile" />
    </List>
  </Sheet>
);

export const options = () => (
  <List gap={24} autofocus>
    <Sheet scrim={false} title="No scrim" trigger={(d) => <Button onPress={d.open}>No scrim</Button>}>
      <Close variant="primary">Close</Close>
    </Sheet>
    <Sheet closeOnPressOutside={false} title="Outside press ignored" trigger={(d) => <Button onPress={d.open}>Keep on outside press</Button>}>
      <Close variant="primary">Close</Close>
    </Sheet>
    <Sheet animated={false} title="No slide" trigger={(d) => <Button onPress={d.open}>No animation</Button>}>
      <Close variant="primary">Close</Close>
    </Sheet>
  </List>
);

// `touch: true` shows the touch look on any screen; an app leaves it out, so only a touch screen gets it.
export const drag = () => (
  <Sheet
    title="Audio and subtitles"
    description="On a touch screen: a bottom sheet with a pill to drag down."
    drag={dragToClose({ touch: true })}
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Audio
      </Button>
    )}
  >
    <List orientation="vertical" gap={16}>
      <Switch label="Subtitles" defaultPressed />
      <Switch label="Audio description" />
    </List>
  </Sheet>
);
