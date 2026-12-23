import { sideInset } from "@tv-ui/core";
import { For, Show, createSignal, onCleanup, untrack, type Element } from "solid-js";
import { Box, Button, List, Text, skeletonColor, useAnnounce, useTheme, useViewport } from "@tv-ui/component";
import { cardSize, type CardVariant } from "../card";
import { lineOf, textOf } from "../shared/style";

interface MessageProps {
  title: string;
  message?: string;
  /** Default: The stage's width less the screen's side inset (`sideInset`) on each side: 1792 on a 1920 TV stage. */
  width?: number;
  /** Default 600. */
  height?: number;
}

export interface EmptyStateProps extends MessageProps {
  /** A button under the message: "Browse titles". */
  actionLabel?: string;
  onAction?: () => void;
  /** Whether its button takes the focus as it appears. Default `true`. */
  autofocus?: boolean;
}

/** Nothing to show yet: a centered title and message, with an optional button that takes focus. */
export function EmptyState(props: EmptyStateProps) {
  return (
    <Message {...props}>
      <Show when={props.actionLabel}>
        <Button autofocus={props.autofocus ?? true} variant="secondary" onPress={() => props.onAction?.()}>
          {props.actionLabel!}
        </Button>
      </Show>
    </Message>
  );
}

export interface ErrorStateProps extends Partial<MessageProps> {
  /** Default "Something went wrong". */
  title?: string;
  /** Shows a Retry button, which takes focus. */
  onRetry?: () => void;
  /** Default "Try again". */
  retryLabel?: string;
  /** A second button: "Go back". */
  onBack?: () => void;
  /** Default "Go back". */
  backLabel?: string;
  /** A code for support, shown small: "Error 1042". */
  code?: string;
  /** Whether Retry (or Back without Retry) takes the focus as it appears: `false` where the user may be elsewhere on the screen. Default `true`. */
  autofocus?: boolean;
}

/**
 * Something failed: a title, a message, an optional code, and Retry and Back buttons. The title is
 * announced when it appears.
 */
export function ErrorState(props: ErrorStateProps) {
  const theme = useTheme();
  const announce = useAnnounce();
  const title = () => props.title ?? "Something went wrong";
  announce(untrack(() => [title(), props.message].filter(Boolean).join(". ")), { interrupt: true });
  return (
    <Message {...props} title={title()}>
      <List gap={theme.spacing.md} height={lineOf(theme, "md") + 2 * theme.spacing.xs}>
        <Show when={props.onRetry}>
          <Button autofocus={props.autofocus ?? true} onPress={() => props.onRetry?.()}>
            {props.retryLabel ?? "Try again"}
          </Button>
        </Show>
        <Show when={props.onBack}>
          <Button autofocus={!props.onRetry && (props.autofocus ?? true)} variant="secondary" onPress={() => props.onBack?.()}>
            {props.backLabel ?? "Go back"}
          </Button>
        </Show>
      </List>
      <Show when={props.code}>
        <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{props.code}</Text>
      </Show>
    </Message>
  );
}

export interface LoadingStateProps {
  /** Announced once when it appears. Default "Loading". */
  label?: string;
  /** The skeleton's shape: a row of cards, or a few rows of them. Default `rail`. */
  layout?: "rail" | "grid";
  /** Card shape of the skeleton. Default `poster`. */
  variant?: CardVariant;
  /** Cards per row. Default 6 (poster) or 4 (landscape). */
  count?: number;
  /** Rows, for `grid`. Default 2. */
  rows?: number;
  /** Artwork width. Default the variant's. */
  cardWidth?: number;
  /** Milliseconds per pulse; `false` for a still skeleton (reduced motion). Default 800. */
  pulse?: number | false;
}

/**
 * Placeholders in the shape of the content on its way: pulsing card skeletons in a rail or a grid,
 * in the skeleton color (`skeletonColor`) the cards' artwork then shows while its image loads.
 * Not focusable; the label is announced once.
 */
export function LoadingState(props: LoadingStateProps) {
  const theme = useTheme();
  const announce = useAnnounce();
  const [dim, setDim] = createSignal(false);
  announce(untrack(() => props.label ?? "Loading"));
  const pulse = untrack(() => props.pulse ?? 800);
  if (pulse !== false) {
    const timer = setInterval(() => setDim((d) => !d), pulse);
    onCleanup(() => clearInterval(timer));
  }
  const size = () => cardSize(props.variant, props.cardWidth);
  const count = () => props.count ?? (props.variant === "landscape" ? 4 : 6);
  const rows = () => (props.layout === "grid" ? (props.rows ?? 2) : 1);
  return (
    <Box direction="column" gap={theme.spacing.lg} alpha={dim() ? 0.5 : 1} transition={pulse === false ? undefined : { alpha: { duration: pulse, easing: "ease-in-out" } }}>
      <Box width={320} height={lineOf(theme, "md")} radius={theme.radius.sm} color={skeletonColor(theme)} />
      <For each={Array.from({ length: rows() }, (_, i) => i)}>
        {() => (
          <Box direction="row" gap={theme.spacing.md} height={size().height}>
            <For each={Array.from({ length: count() }, (_, i) => i)}>
              {() => <Box width={size().width} height={size().height} radius={theme.radius.md} color={skeletonColor(theme)} />}
            </For>
          </Box>
        )}
      </For>
    </Box>
  );
}

/** The centered column EmptyState and ErrorState share. */
function Message(props: MessageProps & { children?: Element }) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width - 2 * sideInset(theme, viewport().width);
  const textWidth = () => Math.min(width(), 1000);
  return (
    <Box width={width()} height={props.height ?? 600} direction="column" justify="center" align="center" gap={theme.spacing.md}>
      <Text {...textOf(theme, "lg", undefined, "title")} width={textWidth()} maxLines={2}>
        {props.title}
      </Text>
      <Show when={props.message}>
        <Text {...textOf(theme, "md", theme.colors.mutedForeground)} width={textWidth()} maxLines={3}>
          {props.message}
        </Text>
      </Show>
      {props.children}
    </Box>
  );
}
