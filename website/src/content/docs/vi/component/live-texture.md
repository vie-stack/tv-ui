---
title: Live Texture
description: Canvas, bitmap hay video của chính ứng dụng, vẽ trong một box theo giao diện của theme.
group: Component
order: 73
---

Hiện các điểm ảnh do ứng dụng tự vẽ hoặc giải mã: dạng sóng âm thanh, bản xem trước của trình biên tập, một trò chơi, một video. Theme cho các góc và màu nền phía sau. Xây trên [Live Texture](/base/live-texture) của base, trang đó nói kỹ về nguồn, bitmap và video.

## Import

```tsx
import { LiveTexture, createLiveSource } from "@tv-ui/component";
// or the subpath alone:
import { LiveTexture } from "@tv-ui/component/live-texture";
```

Thêm extension `liveTexture` của adapter vào ứng dụng: `startSolidTV({ add: [liveTexture] })`, với `liveTexture` từ `@tv-ui/adapter-solidtv/live-texture` (hoặc `startVieStack` và `@tv-ui/adapter-viestack/live-texture`).

## Cách dùng

<tv-preview name="component/live-texture/usage"></tv-preview>

```tsx
const canvas = document.createElement("canvas");
const preview = createLiveSource(canvas);

function draw(frame: number) {
  paint(canvas.getContext("2d")!, frame);
  preview.update();
}

<LiveTexture source={preview} width={960} height={360} />;
```

Vẽ bất cứ lúc nào, rồi gọi `update()`. Không có gì được tải lên giữa hai lần cập nhật.

### Cùng các nút điều khiển

Các nút là component của kit nằm cạnh nó trên cùng stage: điều khiển từ xa tới được như bình thường.

<tv-preview name="component/live-texture/player"></tv-preview>

```tsx
const [playing, setPlaying] = createSignal(true);

<Box direction="column" gap={32} align="start">
  <LiveTexture source={source} width={1200} height={280} />
  <Box direction="row" gap={24} align="center">
    <Button autofocus onPress={() => setPlaying(!playing())}>
      {playing() ? "Pause" : "Play"}
    </Button>
    <Text fontSize={30}>Podcast, episode 12</Text>
  </Box>
</Box>;
```

### Các góc

`radius` bo chính các điểm ảnh; mặc định lấy từ theme. Ba box dùng chung một nguồn, nên chỉ có một texture.

<tv-preview name="component/live-texture/round"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <LiveTexture source={source} width={320} height={320} radius={0} />
  <LiveTexture source={source} width={320} height={320} />
  <LiveTexture source={source} width={320} height={320} radius={160} />
</Box>;
```

## Props

Mọi prop của [Live Texture trong base](/base/live-texture), với mặc định của theme cho `color` và `radius`:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `source` | `LiveSource \| LiveTextureSource \| null` | | Các điểm ảnh: một nguồn tạo bằng `createLiveSource`, hoặc trực tiếp một canvas, `OffscreenCanvas`, `ImageBitmap`, video hay ảnh đã tải. `null` vẽ `fallback` và giải phóng texture. |
| `fit` | `"contain" \| "cover" \| "fill"` | `"contain"` | Hiện toàn bộ, lấp đầy và cắt bớt, hoặc kéo giãn. |
| `live` | `boolean` | `true` với video, còn lại `false` | Tự tải lên GPU, không cần `update()`: video theo từng khung hình nó phát, thứ khác theo mỗi khung hình được vẽ. |
| `alt` | `string` | | Nội dung của nó, dùng cho nhãn của bạn. |
| `fallback` | `Element` | | Được vẽ khi không có nguồn, hoặc khi adapter không vẽ live texture. |
| `color` | `Color` | `colors.muted` | Phía sau các điểm ảnh: xung quanh chúng với `"contain"`, và khi chưa có gì. |
| `radius` | `number` | `radius.md` | Các góc của box và của các điểm ảnh. |

## Focus và phím điều khiển

Không có: nó không nhận focus. Để nhấn được nó, hãy đặt nó trong một [Button](/components/button) hay [Card](/blocks/card).

## Chuột và con trỏ

Không có gì riêng: focusable bao quanh nó nhận hover và click.

## Trợ năng

Nó không được đọc lên. Hãy đưa nội dung nó hiện vào `label` của focusable bao quanh.

## Adapter

Cần extension tuỳ chọn `liveTexture` của adapter; không có nó thì `fallback` hiện ra. Ứng dụng không import thì không mang theo chút mã nào của nó. Xem [trang base](/base/live-texture#adapter) để biết trình duyệt yêu cầu gì với các điểm ảnh.

## Theme token

`colors.muted`, `radius.md`.
