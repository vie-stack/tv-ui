---
title: Live Texture
description: Một box vẽ các điểm ảnh do chính trang tạo ra, canvas, bitmap hay video, và cập nhật tại chỗ.
group: Base
order: 53
---

`LiveTexture` vẽ các điểm ảnh mà ứng dụng của bạn tự tạo hoặc giải mã: canvas 2D hay WebGL, `ImageBitmap`, video. Renderer vẽ chúng cùng phần còn lại của stage, nên chúng được cắt, bo góc, mờ dần và nằm dưới menu như mọi box khác. Chúng chỉ được tải lên lại khi bạn báo là đã đổi, vào đúng texture cũ, và texture được giải phóng khi box biến mất. Với một bức ảnh có địa chỉ, hãy dùng [Image](/base/image).

## Import

```tsx
import { LiveTexture, createLiveSource } from "@tv-ui/base";
// or the subpath alone:
import { LiveTexture } from "@tv-ui/base/live-texture";
```

Nó cần extension tuỳ chọn `liveTexture` của adapter:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { liveTexture } from "@tv-ui/adapter-solidtv/live-texture";

const { render } = await startSolidTV({ add: [liveTexture] });
```

Trên `@tv-ui/adapter-viestack`, import cùng tên nằm ở `@tv-ui/adapter-viestack/live-texture` và được đưa cho `startVieStack`. Mã của ứng dụng không đổi.

## Cách dùng

<tv-preview name="base/live-texture/usage"></tv-preview>

```tsx
const canvas = document.createElement("canvas");
const preview = createLiveSource(canvas);

function draw(frame: number) {
  paint(canvas.getContext("2d")!, frame);
  preview.update();
}

<LiveTexture source={preview} width={960} height={360} radius={24} />;
```

`createLiveSource(pixels)` tạo một nguồn; `update()` báo rằng các điểm ảnh đã đổi. Nhiều lần gọi trước một khung hình chỉ tải lên một lần, và nguồn không ai cập nhật thì không tốn gì ở mỗi khung hình. Một nguồn trong nhiều box là một texture.

### Cập nhật khi có thay đổi

Ở đây không có gì chạy giữa hai lần nhấn OK: mỗi lần nhấn vẽ lại canvas rồi gọi `update()`.

<tv-preview name="base/live-texture/update"></tv-preview>

```tsx
const source = createLiveSource(canvas);

<Box direction="column" gap={32}>
  <LiveTexture source={source} width={960} height={240} radius={16} />
  <Button
    autofocus
    label="Step"
    onPress={() => {
      drawNext(canvas);
      source.update();
    }}
  >
    <Text>Step</Text>
  </Button>
</Box>;
```

### Cách lấp khung

`fit` cho biết các điểm ảnh lấp box thế nào. Với `"contain"`, `color` của box hiện ra xung quanh.

<tv-preview name="base/live-texture/fit"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <LiveTexture source={source} fit="contain" width={360} height={360} />
  <LiveTexture source={source} fit="cover" width={360} height={360} />
  <LiveTexture source={source} fit="fill" width={360} height={360} />
</Box>;
```

### Bitmap và video

Truyền một bitmap khác cho `update()` để thay nó. Bộ kit không bao giờ đóng bitmap: hãy tự đóng cái cũ khi đã có cái khác thay chỗ.

```tsx
const frames = createLiveSource();

async function show(blob: Blob) {
  const old = frames.source as ImageBitmap | null;
  frames.update(await createImageBitmap(blob));
  old?.close();
}
```

Video không cần `update()`: nó được theo dõi trong khi phát, và video đang dừng không tốn gì.

```tsx
const video = document.createElement("video");
video.src = "/clips/intro.mp4";
video.muted = true;
void video.play();

<LiveTexture source={video} width={1280} height={720} fit="cover" />;
```

### Không có gì để hiện

<tv-preview name="base/live-texture/fallback"></tv-preview>

```tsx
<LiveTexture
  source={null}
  width={640}
  height={240}
  color="#262626ff"
  fallback={<Text>No preview yet</Text>}
/>;
```

## Props

Mọi prop của [Box](/base/host#box) trừ `children`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `source` | `LiveSource \| LiveTextureSource \| null` | | Các điểm ảnh: một nguồn tạo bằng `createLiveSource`, hoặc trực tiếp một canvas, `OffscreenCanvas`, `ImageBitmap`, video hay ảnh đã tải. `null` vẽ `fallback` và giải phóng texture. |
| `fit` | `"contain" \| "cover" \| "fill"` | `"contain"` | Hiện toàn bộ, lấp đầy và cắt bớt, hoặc kéo giãn. |
| `live` | `boolean` | `true` với video, còn lại `false` | Tự tải lên GPU, không cần `update()`: video theo từng khung hình nó phát, thứ khác theo mỗi khung hình được vẽ. |
| `alt` | `string` | | Nội dung của nó, dùng cho nhãn của bạn. |
| `fallback` | `Element` | | Được vẽ khi không có nguồn, hoặc khi adapter không vẽ live texture. |

`createLiveSource(source?)` trả về một `LiveSource`:

| Thành phần | Mô tả |
| --- | --- |
| `source` | Các điểm ảnh hiện tại, hoặc `null`. |
| `update(source?)` | Các điểm ảnh đã đổi; nếu có tham số, từ nay chúng là của đối tượng đó (`null` là không có gì). |
| `subscribe(listener)` | Gọi `listener` sau mỗi `update()`; trả về hàm để dừng. Adapter dùng nó. |

Hãy đặt `width` và `height` cho box: nó không lấy kích thước của các điểm ảnh.

## Focus và phím điều khiển

Không có: live texture không nhận focus. Để nhấn được nó, hãy đặt nó trong một [Button](/base/button).

## Chuột và con trỏ

Không có gì riêng: focusable bao quanh nó nhận hover và click.

## Trợ năng

Nó không được đọc lên. Hãy đưa nội dung nó hiện vào `label` của focusable bao quanh.

## Adapter

Component tuỳ chọn `LiveTexture` trong host contract vẽ một `LiveSource` (`HostLiveTextureProps`: `source`, `fit`, `radius` và kích thước box); `useHasLiveTexture()` cho biết adapter có nó hay không, và nếu không thì `fallback` hiện ra. `@tv-ui/adapter-solidtv/live-texture` và `@tv-ui/adapter-viestack/live-texture` thêm nó với hành vi như nhau: mỗi lần cập nhật ghi vào đúng texture GPU cũ, kích thước mới tạo texture mới, và box cuối cùng hiện nguồn đó sẽ giải phóng nó.

Những gì trình duyệt yêu cầu với các điểm ảnh:

- Canvas WebGL cần `preserveDrawingBuffer: true`, hoặc gọi `update()` trong cùng tác vụ với lệnh vẽ; sau đó các điểm ảnh của nó không còn nữa.
- Điểm ảnh từ trang khác (ảnh hay video không có CORS) không tải lên được: không có gì được vẽ.
- Context 2D nhận màu CSS. [`tvApp`](/docs/new-app) biến các literal `"#rrggbbaa"` thành số cho renderer, kể cả màu của theme: hãy đưa màu của theme qua `numberToColor` từ `@tv-ui/core` trước (`context.fillStyle = numberToColor(theme.colors.primary)`).
- Hãy vẽ nguồn ở đúng kích thước nó hiện. Một canvas 4K trong box nhỏ vẫn tải lên toàn bộ điểm ảnh ở mỗi lần cập nhật.

## Theme token

Không có. [Live Texture](/components/live-texture) có style đọc theme.
