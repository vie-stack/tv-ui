---
title: Image
description: Hình ảnh có style, với placeholder, fallback, cách lấp khung và bo góc.
group: Component
order: 60
---

`Image` vẽ một bức ảnh (poster, thumbnail, banner, logo) trong một box có kích thước bạn đặt. Khi ảnh đang tải, box hiện màu skeleton (`skeletonColor(theme)`, chính màu `colors.secondary` mà [Skeleton](/components/skeleton) vẽ), không bao giờ là màu trắng; khi ảnh tới, nó hiện dần theo motion của theme; khi không tải được, một icon ảnh và chữ `alt` thế chỗ, nên bố cục không bao giờ bị xô lệch. Nó được xây dựng trên [Image](/base/image) của base.

Một ảnh không phải điểm dừng focus. Để bấm được một ảnh, hãy đặt nó trong một focusable (xem [Poster có focus](#poster-có-focus)).

## Import

```tsx
import { Image } from "@tv-ui/component";
```

Ảnh được vẽ bởi module image tuỳ chọn của adapter, thêm vào nơi tạo app (xem [Adapter](#adapter)):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { image } from "@tv-ui/adapter-solidtv/image";

const { render } = createRendererWith([image]);
```

## Cách dùng

<tv-preview name="component/image/usage"></tv-preview>

```tsx
<Image
  src="/images/aurora-wide.jpg"
  alt="Aurora: green lights over a mountain range"
  width={640}
  height={360}
/>;
```

### Cách lấp khung

`fit` đặt cách ảnh lấp box. `cover` (mặc định) lấp đầy và cắt bớt mép: thumbnail và poster. `contain` hiện trọn ảnh trong box: logo và sơ đồ. `fill` kéo giãn ảnh cho vừa box:

<tv-preview name="component/image/fit"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <Image src="/images/panorama.jpg" fit="cover" width={360} height={360} />
  <Image src="/images/panorama.jpg" fit="contain" width={360} height={360} />
  <Image src="/images/panorama.jpg" fit="fill" width={360} height={360} />
</Box>;
```

### Tỉ lệ khung hình

Với `width` và `aspectRatio` (rộng chia cao), box có chiều cao ngay trước khi ảnh tới, nên nội dung xung quanh giữ nguyên chỗ:

<tv-preview name="component/image/aspectRatio"></tv-preview>

```tsx
<Box direction="row" gap={40} align="start">
  <Image src="/images/ocean-wide.jpg" width={640} aspectRatio={16 / 9} />
  <Image src="/images/ocean-tall.jpg" width={240} aspectRatio={2 / 3} />
</Box>;
```

Với `width` mà không có `height` lẫn `aspectRatio`, chiều cao theo tỉ lệ của chính bức ảnh khi nó tải xong (xem [Sự kiện tải](#sự-kiện-tải)).

### Fallback

Một ảnh không tải được (sai địa chỉ, lỗi mạng) hiện một icon ảnh và, trong box rộng từ 200 pixel trở lên, chữ `alt` của nó. Truyền `fallback` để tự vẽ, chẳng hạn tên phim; `showFallback={false}` để lại box màu skeleton:

<tv-preview name="component/image/fallback"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <Image
    src="/images/does-not-exist.jpg"
    alt="The poster could not load"
    width={480}
    height={270}
  />
  <Image
    src="/images/does-not-exist.jpg"
    width={480}
    height={270}
    fallback={
      <Box
        width={480}
        height={270}
        direction="row"
        justify="center"
        align="center"
      >
        <Text fontSize={40} color={theme.colors.mutedForeground}>
          Night City
        </Text>
      </Box>
    }
  />
</Box>;
```

`placeholder` vẽ thứ gì đó lên box trong khi ảnh đang tải, như tên phim hay một spinner.

### Góc, nền và tint

`radius` bo góc của chính bức ảnh (mặc định `radius.md`; `0` để vuông). `color` là box phía sau ảnh, hiện khi ảnh đang tải và quanh một ảnh `contain` (mặc định là màu skeleton): truyền màu khác cho riêng một ảnh, hoặc `"#00000000"` để bỏ. `tint` nhân với màu của ảnh: trắng (mặc định) giữ nguyên, xám làm logo dịu đi:

<tv-preview name="component/image/look"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Image
    src="/images/forest-tall.jpg"
    width={240}
    height={360}
    radius={theme.radius.lg}
  />
  <Image src="/images/forest-tall.jpg" width={240} height={360} radius={0} />
  <Image
    src="/images/logo.png"
    fit="contain"
    width={240}
    height={120}
    color="#00000000"
  />
  <Image
    src="/images/logo.png"
    fit="contain"
    width={240}
    height={120}
    color="#00000000"
    tint="#737373ff"
  />
</Box>;
```

### Poster có focus

Một hàng poster là màn hình phổ biến nhất của app TV. Mỗi poster là một [Focusable](/base/host#focusable) (hoặc [Button](/base/button) của base) với ảnh bên trong: focusable nhận focus và có viền; ảnh lấp đầy nó. Đặt tên phim làm `label` của focusable, vì ảnh không nói gì với trình đọc màn hình:

<tv-preview name="component/image/posters"></tv-preview>

```tsx
function Poster(props: { id: string; title: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Focusable
      label={props.title}
      onPress={props.onPress}
      width={240}
      height={360}
      style={{
        radius: theme.radius.md,
        border: { width: 0, color: theme.colors.ring },
        $focus: {
          border: { width: theme.focus.ringWidth, color: theme.colors.ring },
        },
      }}
    >
      <Image
        src={`/images/${props.id}-tall.jpg`}
        alt={props.title}
        width={240}
        height={360}
      />
    </Focusable>
  );
}

<List autofocus gap={32}>
  <For each={titles}>
    {(t) => <Poster id={t.id} title={t.title} onPress={() => play(t)} />}
  </For>
</List>;
```

### Bộ sưu tập có chọn

Các thumbnail đổi ảnh chính là control: mỗi cái là một focusable có label nói nó hiện gì và cái nào đang được chọn:

<tv-preview name="component/image/gallery"></tv-preview>

```tsx
const [selected, setSelected] = createSignal(0);

<Box direction="column" gap={32}>
  <Image
    src={`/images/${titles[selected()].id}-wide.jpg`}
    alt={titles[selected()].title}
    width={800}
    height={450}
  />
  <List autofocus gap={24} selected={selected()}>
    <For each={titles}>
      {(t, i) => (
        <Focusable
          label={`Show ${t.title}${i() === selected() ? ", selected" : ""}`}
          onPress={() => setSelected(i())}
          width={144}
          height={81}
          style={{
            radius: theme.radius.sm,
            border: {
              width: i() === selected() ? 3 : 0,
              color: theme.colors.primary,
            },
            $focus: {
              border: {
                width: theme.focus.ringWidth,
                color: theme.colors.ring,
              },
            },
          }}
        >
          <Image
            src={`/images/${t.id}-wide.jpg`}
            width={144}
            height={81}
            radius={theme.radius.sm}
          />
        </Focusable>
      )}
    </For>
  </List>
</Box>;
```

### Sự kiện tải

`onLoad` nhận kích thước gốc của ảnh, `onError` nhận lỗi, và `onStatusChange` nhận từng trạng thái (`"empty"`, `"loading"`, `"loaded"`, `"error"`). Ở đây chiều cao theo tỉ lệ của ảnh:

<tv-preview name="component/image/status"></tv-preview>

```tsx
const [size, setSize] = createSignal("Loading…");

<Box direction="row" gap={40} align="center">
  <Image
    src="/images/city-wide.jpg"
    width={480}
    onLoad={(s) => setSize(`Loaded: ${s.width} × ${s.height} px`)}
  />
  <Text>{size()}</Text>
</Box>;
```

Renderer có thể chờ tới khi ảnh nằm trên màn hình mới tải, nên một ảnh ở xa ngoài màn hình vẫn `"loading"` cho tới khi được cuộn vào.

## Props

Mọi prop của [Image base](/base/image), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `src` | `string` | | Địa chỉ của ảnh: một URL, một đường dẫn hoặc một `data:` URL. |
| `width`, `height` | `number` | | Kích thước box. Ảnh không quyết định kích thước box. |
| `alt` | `string` | | Ảnh hiện gì: vẽ trong fallback, và giữ lại cho label của bạn. |
| `fit` | `"cover" \| "contain" \| "fill"` | `"cover"` | Cách ảnh lấp box. |
| `aspectRatio` | `number` | | Rộng chia cao: chiều cao tính từ `width` trước khi ảnh tới. |
| `radius` | `number` | `radius.md` | Bo góc ảnh. |
| `color` | `Color` | `skeletonColor(theme)` | Box phía sau ảnh, hiện khi ảnh đang tải. |
| `tint` | `Color` | trắng | Nhân với màu của ảnh. |
| `svg` | `boolean` | `false` | Nguồn là SVG mà địa chỉ không kết thúc bằng `.svg` (một `data:` URL). |
| `placeholder` | `Element` | | Vẽ lên box trong khi ảnh đang tải. |
| `fallback` | `Element` | icon ảnh và `alt` | Vẽ khi không có ảnh. |
| `showFallback` | `boolean` | `true` | `false` bỏ fallback mặc định. |
| `fadeIn` | `Motion` | motion của theme | Cách ảnh hiện dần. |
| `onLoad` | `(size: { width: number; height: number }) => void` | | Ảnh đã tải, kèm kích thước gốc. |
| `onError` | `(error: Error) => void` | | Ảnh không tải được. |
| `onStatusChange` | `(status: ImageStatus) => void` | | Mỗi trạng thái mới. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| đang tải | Box màu skeleton, kèm `placeholder` nếu có. Ảnh không vẽ gì cho tới khi tải xong, trên mọi adapter: không có box trắng. |
| đã tải | Ảnh hiện dần lên trên box. |
| lỗi, hoặc không có `src` | Icon ảnh màu `colors.mutedForeground` và `alt` bên dưới, hoặc `fallback`. |

## Focus và phím remote

Ảnh không nhận focus và không xử lý phím. Đặt nó trong một focusable để bấm bằng OK, như trong [Poster có focus](#poster-có-focus).

## Chuột và con trỏ

Ảnh tự nó không nhận hover hay click; focusable bao quanh nó nhận, khi [`usePointer`](/base/pointer) đang chạy: hover đánh dấu nó, click hoặc chạm sẽ chuyển focus tới nó và bấm nó.

## Trợ năng

Ảnh không được đọc. Hãy nói ảnh bấm được làm gì trong `label` của focusable (`"Highlands"`, `"Show Night City, selected"`), không dùng tên file. Ảnh trang trí không cần gì. Fallback giữ kích thước box, nên không có gì xung quanh xê dịch khi một ảnh lỗi.

## Adapter

`Image` vẽ bằng host component `Image` tuỳ chọn của adapter. Với `@tv-ui/adapter-solidtv` đó là module tuỳ chọn `image` (`@tv-ui/adapter-solidtv/image`): một `<view src>` có `fit` thành `resizeMode` của renderer, `tint` là màu của node, và việc tải xong hay lỗi đến từ sự kiện `loaded` và `failed` của renderer. Renderer tải ảnh khi nó lần đầu xuất hiện trên màn hình. Với `@tv-ui/adapter-viestack`, extension `image` cùng tên vẽ ảnh; trên cả hai, ảnh không vẽ gì cho tới khi tải xong, nên màu của box hiện trong lúc tải. Không có module này, mọi Image hiện fallback, nên một app không hiện ảnh nào không phải mang theo module.

## Theme token

`colors.secondary` (box, qua `skeletonColor`), `mutedForeground` (icon và chữ fallback); `radius.md`; `motion.duration`, `motion.easing` (hiện dần); `typography.fontFamily`, `sm` (chữ fallback); `spacing.xs`, `sm`.
