import type { ElementNode } from "@solidtv/solid";
import { Announcer } from "@solidtv/solid/primitives";
import type { HostAdapter } from "@tv-ui/base";
import { Box, Focusable, List, Text, VirtualList } from "./host";
import { listHooks } from "./list-hooks";
import { usePointer } from "./pointer";
import { measureText, openTextInput } from "./text";
import { viewport } from "./viewport";

/** tv-ui on @solidtv/solid. Hand it to `<HostProvider adapter={solidtv}>`, or use this package's `createRenderer`. */
export const solidtv: HostAdapter = {
  name: "solidtv",
  Box,
  Text,
  Focusable,
  List,
  VirtualList,
  usePointer,
  announce(message, options) {
    Announcer.speak(message, { append: !options?.interrupt });
  },
  // `instant` comes with the focusScope extension (./focus-scope): without it, focus moves as usual.
  // `scroll: false` gives the focus as a click does (`pointerFocus`): the lists around it stay put.
  focus(node, options) {
    if (options?.scroll === false) listHooks.pointerFocus?.(node as ElementNode);
    (node as ElementNode).setFocus();
  },
  measureText,
  openTextInput,
  viewport,
};
