// The question an app asks before it exits on Back from its first screen: the styled AlertDialog, its
// title and description centered, Cancel and Exit side by side under them as wide as the panel, the
// focus on Cancel. Back again or Cancel closes it, and the focus goes back to where it was; Exit
// leaves the app. The frame of `createNavigation` shows it where the app can exit (./router); its
// texts come from the app (i18n).
import type { Element } from "solid-js";
import { AlertDialog } from "@tv-ui/component";

/** The texts of the exit confirmation, each in the app's language. Any left out is the English default. */
export interface ExitConfirmText {
  /** The title. Default `"Exit"`. */
  title?: string;
  /** The question under it. Default `"Are you sure you want to exit?"`. */
  description?: string;
  /** The button that leaves the app, on the right. Default `"Exit"`. */
  exit?: string;
  /** The button that closes the question, on the left; it has the focus when it opens. Default `"Cancel"`. */
  cancel?: string;
}

/** The English texts {@link ExitConfirm} shows for any {@link ExitConfirmText} left out. */
export const EXIT_CONFIRM_TEXT: Required<ExitConfirmText> = {
  title: "Exit",
  description: "Are you sure you want to exit?",
  exit: "Exit",
  cancel: "Cancel",
};

export interface ExitConfirmProps {
  /** Shown while `true`. */
  open: boolean;
  /** Called with `false` when Back, Cancel or Exit closes it. */
  onOpenChange: (open: boolean) => void;
  /** Called by Exit: leave the app. */
  onExit: () => void;
  /** Its texts. Default {@link EXIT_CONFIRM_TEXT}. */
  text?: ExitConfirmText;
}

/**
 * Asks before the app exits: the styled {@link AlertDialog} as it looks by default, the title and the
 * description centered, Cancel (gray) and Exit (the primary fill) side by side below, each half the
 * panel's width. Cancel has the focus when it opens (OK on it, or Back, keeps the app open, and the
 * focus goes back to what had it); Right goes to Exit. Focus shows as the ring, never a scale. No pill
 * on any screen. It needs the adapter's `overlay` extension, which `startSolidTV` and `startVieStack`
 * turn on.
 */
export function ExitConfirm(props: ExitConfirmProps): Element {
  const text = (key: keyof ExitConfirmText) => props.text?.[key] ?? EXIT_CONFIRM_TEXT[key];
  return (
    <AlertDialog
      open={props.open}
      onOpenChange={(open) => props.onOpenChange(open)}
      title={text("title")}
      description={text("description")}
      cancelLabel={text("cancel")}
      confirmLabel={text("exit")}
      onConfirm={() => props.onExit()}
    />
  );
}
