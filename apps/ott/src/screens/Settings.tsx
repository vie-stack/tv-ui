import { SettingsList } from "@tv-ui/block/settings-list";
import { appRoot, back, paths, push } from "../router";
import { audio, autoplay, profile, quality, setAudio, setAutoplay, setQuality, setShowScrollBars, setSubtitles, showScrollBars, subtitles } from "../state";
import { Shell } from "./Shell";
import { hasScrollBars } from "@tv-ui/app/scroll-bars";
import { inset, stage } from "../layout";

export function Settings() {
  return (
    <Shell section="settings">
      <SettingsList
        x={inset}
        autofocus
        width={Math.min(1200, stage.width - 2 * inset)}
        onBack={back}
        items={[
          { kind: "toggle", id: "autoplay", label: "Autoplay next episode", value: autoplay(), onChange: setAutoplay },
          { kind: "toggle", id: "subtitles", label: "Subtitles", value: subtitles(), onChange: setSubtitles },
          // Desktop only: a TV has no scroll bars to show.
          ...(hasScrollBars() ? [{ kind: "toggle" as const, id: "scroll-bars", label: "Show scroll bars", value: showScrollBars(), onChange: setShowScrollBars }] : []),
          { kind: "choice", id: "quality", label: "Video quality", description: "Higher quality uses more data", options: ["Auto", "High", "Medium", "Low"], value: quality(), onChange: setQuality },
          { kind: "choice", id: "audio", label: "Audio language", options: ["English", "Spanish", "French", "Japanese"], value: audio(), onChange: setAudio },
          { kind: "link", id: "downloads", label: "Downloads", value: "None", onPress: () => push(paths.message("downloads")) },
          { kind: "link", id: "network", label: "Test connection", description: "Shows the error screen", onPress: () => push(paths.message("offline")) },
          { kind: "link", id: "profile", label: "Switch profile", value: profile().name, onPress: () => push(appRoot) },
        ]}
      />
    </Shell>
  );
}
