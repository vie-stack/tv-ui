// Live versions of the examples on docs/block/rank-rail.
import { List, useTheme } from "@tv-ui/component";
import { RankRail, RankRailSkeleton } from "@tv-ui/block/rank-rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { posters } from "./data";

export const usage = () => <RankRail autofocus title="Top 10 this week" items={posters} width={1600} onSelect={(item) => console.log("open", item.title)} />;

export const focusMaskRail = () => (
  <List orientation="vertical" autofocus gap={40} width={1600}>
    <RankRail title="Top 10 this week" items={posters} width={1600} fixedFocus scrollPastEnd focusMask={focusMask()} />
  </List>
);

export const skeleton = () => <RankRailSkeleton title="Top 10 this week" width={1600} />;

export const outline = () => {
  const theme = useTheme();
  return <RankRail autofocus title="Top 10 this week" items={posters} width={1600} numberColor={theme.colors.muted} numberOutline={theme.colors.foreground} />;
};
