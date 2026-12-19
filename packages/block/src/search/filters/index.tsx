// Opt-in: SearchPanel's filter chips (All, Movies, TV shows…), a styled Tabs bar of `variant="chip"`.
// Its own module, so a panel without chips carries none of the Tabs:
// <SearchPanel filters={<SearchFilters items={…} value={…} onValueChange={…} />} … />
import type { Element } from "solid-js";
import { Tabs, type OmitProps, type TabsProps } from "@tv-ui/component";

export interface SearchFiltersProps extends OmitProps<TabsProps, "variant" | "size"> {}

/**
 * The chips under a `SearchPanel`'s heading that filter its results: give it as the panel's `filters`.
 * A styled Tabs bar of `variant="chip"` and `size="sm"`: every chip filled with `colors.secondary`, the
 * selected one with `colors.primary`; the focused one takes the theme's focus fill, with no scale. Left
 * and Right move between the chips, OK (or a click, or the focus with `activation="automatic"`) selects
 * one; its `onValueChange` then asks for the results again. Takes every prop of the Tabs but `variant`
 * and `size`.
 */
export function SearchFilters(props: SearchFiltersProps): Element {
  return <Tabs {...props} variant="chip" size="sm" />;
}
