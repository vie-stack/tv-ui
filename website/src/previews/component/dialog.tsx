// Live versions of the examples on docs/component/dialog.
import { createSignal } from "solid-js";
import { AlertDialog, Box, Button, Dialog, Input, List, Switch, Text, useOverlay, useTheme } from "@tv-ui/component";
import { dragToClose } from "@tv-ui/component/dialog/drag";
import { headerFade } from "@tv-ui/component/dialog/header-fade";
import { dialogResize } from "@tv-ui/component/dialog/resize";
import { Caption, StatusMark } from "../shared/overlays";

function Body(props: { children: string }) {
  const theme = useTheme();
  return (
    <Text fontSize={theme.typography.md.fontSize} lineHeight={theme.typography.md.lineHeight} color={theme.colors.surfaceForeground} width={760}>
      {props.children}
    </Text>
  );
}

/** A footer button that closes the dialog around it. */
function Close(props: { children: string; variant?: "primary" | "secondary" | "danger"; onPress?: () => void }) {
  const dialog = useOverlay();
  return (
    <Button variant={props.variant ?? "secondary"} onPress={() => (props.onPress?.(), dialog.close())}>
      {props.children}
    </Button>
  );
}

export const usage = () => (
  <Dialog
    defaultOpen
    title="Sign out of this TV?"
    description="Your profiles and downloads stay on your account."
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Sign out
      </Button>
    )}
    footer={
      <>
        <Close>Cancel</Close>
        <Close variant="primary">Sign out</Close>
      </>
    }
  />
);

export const sizes = () => (
  <List gap={24} autofocus>
    {(["sm", "md", "lg"] as const).map((size) => (
      <Dialog
        size={size}
        title={`A "${size}" dialog`}
        description="640, 880 or 1200 pixels wide."
        trigger={(d) => <Button onPress={d.open}>{size}</Button>}
        footer={<Close variant="primary">OK</Close>}
      />
    ))}
  </List>
);

export const form = () => {
  const [name, setName] = createSignal("Living room");
  return (
    <Box direction="column" gap={24}>
      <Dialog
        title="Rename this TV"
        description="Other devices show this name."
        trigger={(d) => (
          <Button autofocus onPress={d.open}>
            Rename
          </Button>
        )}
        footer={
          <>
            <Close>Cancel</Close>
            <Close variant="primary">Save</Close>
          </>
        }
      >
        <List orientation="vertical" gap={24}>
          <Input label="Name" value={name()} onValueChange={setName} width={800} />
          <Switch label="Show on the home screen" defaultPressed />
        </List>
      </Dialog>
      <Caption>{`Name: ${name()}`}</Caption>
    </Box>
  );
};

export const icon = () => (
  <Dialog
    title="Connection lost"
    description="The stream will resume when the network is back."
    icon={<StatusMark glyph="!" color="#f59e0bff" />}
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Show
      </Button>
    )}
    footer={<Close variant="primary">OK</Close>}
  />
);

const TERMS = Array.from(
  { length: 8 },
  (_, i) =>
    `${i + 1}. The service is provided for personal, non-commercial use. Content may vary by region and may change over time. Some titles need an additional subscription.`,
);

export const scrolling = () => (
  <Dialog
    title="Terms of use"
    bodyHeight={420}
    bodyLabel="Terms of use, press Down to read on"
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Read the terms
      </Button>
    )}
    footer={
      <>
        <Close>Decline</Close>
        <Close variant="primary">Accept</Close>
      </>
    }
  >
    <Box direction="column" gap={16}>
      {TERMS.map((t) => (
        <Body>{t}</Body>
      ))}
    </Box>
  </Dialog>
);

export const dismissal = () => (
  <List gap={24} autofocus>
    <Dialog
      title="Back only"
      description="A press outside does nothing here."
      closeOnPressOutside={false}
      trigger={(d) => <Button onPress={d.open}>No outside press</Button>}
      footer={<Close variant="primary">Done</Close>}
    />
    <Dialog
      title="Use the button"
      description="Back, Escape and a press outside are all ignored."
      closeOnBack={false}
      closeOnPressOutside={false}
      closeButton={false}
      trigger={(d) => <Button onPress={d.open}>Button only</Button>}
      footer={<Close variant="primary">Done</Close>}
    />
    <Dialog
      title="No scrim"
      description="The app stays visible; it still takes no pointer."
      scrim={false}
      trigger={(d) => <Button onPress={d.open}>No scrim</Button>}
      footer={<Close variant="primary">Done</Close>}
    />
  </List>
);

export const unsaved = () => {
  const [open, setOpen] = createSignal(false);
  const [dirty, setDirty] = createSignal(false);
  const [asking, setAsking] = createSignal(false);
  return (
    <Box direction="column">
      <Button autofocus onPress={() => (setDirty(false), setOpen(true))}>
        Edit profile
      </Button>
      <Dialog
        open={open()}
        onOpenChange={setOpen}
        onBeforeClose={(reason) => {
          if (reason === "close" || !dirty()) return true;
          setAsking(true);
          return false;
        }}
        title="Edit profile"
        footer={
          <>
            <Close>Cancel</Close>
            <Close variant="primary">Save</Close>
          </>
        }
      >
        <Input label="Display name" defaultValue="Ada" onValueChange={() => setDirty(true)} width={800} />
      </Dialog>
      <AlertDialog
        open={asking()}
        onOpenChange={setAsking}
        title="Discard your changes?"
        confirmLabel="Discard"
        variant="danger"
        onConfirm={() => setOpen(false)}
      />
    </Box>
  );
};

export const nested = () => (
  <Dialog
    title="Settings"
    description="Open another dialog from this one: Back closes the top one first."
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Settings
      </Button>
    )}
    footer={
      <>
        <Dialog
          size="sm"
          title="Advanced"
          description="A second dialog, above the first."
          trigger={(d) => <Button onPress={d.open}>Advanced…</Button>}
          footer={<Close variant="primary">Back</Close>}
        />
        <Close variant="primary">Done</Close>
      </>
    }
  />
);

export const controlled = () => {
  const [open, setOpen] = createSignal(false);
  const [log, setLog] = createSignal("Closed");
  return (
    <Box direction="column" gap={24}>
      <Button
        autofocus
        onPress={() => {
          setOpen(true);
          // The app closes it when its work is done.
          setTimeout(() => setOpen(false), 3000);
        }}
      >
        Check for updates
      </Button>
      <Caption>{log()}</Caption>
      <Dialog
        open={open()}
        onOpenChange={(o, reason) => (setOpen(o), setLog(o ? "Open" : `Closed (${reason})`))}
        title="Checking for updates…"
        description="This closes by itself in three seconds."
      />
    </Box>
  );
};

export const motion = () => (
  <List gap={24} autofocus>
    {(["scale", "fade", "slide", "none"] as const).map((entrance) => (
      <Dialog
        entrance={entrance}
        animated={entrance !== "none"}
        title={`Entrance: ${entrance}`}
        trigger={(d) => <Button onPress={d.open}>{entrance}</Button>}
        footer={<Close variant="primary">OK</Close>}
      />
    ))}
  </List>
);

// Its content grows and shrinks while it is open: the panel eases to each height from its middle.
export const resize = () => {
  const [details, setDetails] = createSignal(false);
  return (
    <Dialog
      title="Download quality"
      resize={dialogResize()}
      trigger={(d) => (
        <Button autofocus onPress={d.open}>
          Quality
        </Button>
      )}
      footer={<Close variant="primary">Done</Close>}
    >
      <List orientation="vertical" gap={16}>
        <Switch label="Show details" pressed={details()} onPressedChange={setDetails} />
        {details() && <Body>High uses about 1.4 GB an hour, standard about 0.7 GB. Downloads made before a change keep their quality.</Body>}
      </List>
    </Dialog>
  );
};

// More rows than the dialog has room for: they fade out a little below the title as they scroll.
export const headerGap = () => (
  <Dialog
    title="Settings"
    headerFade={headerFade()}
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Settings
      </Button>
    )}
  >
    <List orientation="vertical" gap={16}>
      {["Autoplay", "Subtitles", "Audio description", "Reminders", "High contrast", "Large text", "Data saver", "Kids profile", "Previews", "Sounds", "Voice search", "Quick start"].map((label) => (
        <Switch label={label} />
      ))}
    </List>
  </Dialog>
);

// `touch: true` shows the touch look on any screen; an app leaves it out, so only a touch screen gets it.
export const drag = () => (
  <Dialog
    title="Continue on your phone?"
    description="Drag the pill down to close, or let go early and it springs back."
    drag={dragToClose({ touch: true })}
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Open
      </Button>
    )}
    footer={<Close variant="primary">Continue</Close>}
  />
);

// With a mouse and no touch screen: centered, with the pill on top for the mouse to drag down.
export const dragDesktop = () => (
  <Dialog
    title="Sign out of this TV?"
    description="Drag the pill down with the mouse to close, or click it."
    drag={dragToClose({ touch: false, pointer: true })}
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Open
      </Button>
    )}
    footer={<Close variant="primary">Sign out</Close>}
  />
);

export const centeredTitle = () => (
  <Dialog
    title="Display settings"
    description="Balanced across the full header width, even with the close button."
    titleAlign="center"
    drag={dragToClose({ touch: false, pointer: true })}
    trigger={(d) => (
      <Button autofocus onPress={d.open}>
        Open
      </Button>
    )}
    footer={<Close variant="primary">Done</Close>}
  />
);

export const styling = () => {
  const theme = useTheme();
  return (
    <Dialog
      title="Now playing on your phone"
      description="Custom fill, corner radius and padding."
      color={theme.colors.secondary}
      radius={4}
      padding={64}
      trigger={(d) => (
        <Button autofocus onPress={d.open}>
          Open
        </Button>
      )}
      footer={<Close variant="primary">OK</Close>}
    />
  );
};
