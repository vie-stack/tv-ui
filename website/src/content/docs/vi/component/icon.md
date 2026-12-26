---
title: Icon
description: Icon vector theo màu của theme, ở kích thước đọc được từ bên kia căn phòng.
group: Component
order: 61
---

`Icon` vẽ một icon vector một màu ở kích thước cho TV (`sm` 24, `md` 32, `lg` 48 pixel) bằng màu foreground của theme, hoặc màu của một tone. Nó vẽ bất kỳ icon nào trong [bộ icon](#bộ-icon), một icon của riêng bạn, một SVG hay một file ảnh. Nó được xây dựng trên [Icon](/base/icon) của base.

Một icon được vẽ một lần, màu trắng, rồi được tô màu (tint): đổi màu (khi focus, khi thả tim) không tốn thêm ảnh mới.

## Import

```tsx
import { Icon } from "@tv-ui/component";
import { play, search, star } from "@tv-ui/component/icons";
```

Mỗi icon trong bộ là một export riêng: app chỉ mang theo những icon nó import. Icon được vẽ như ảnh, với module image tuỳ chọn của adapter (xem [Adapter](#adapter)).

## Cách dùng

<tv-preview name="component/icon/usage"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <Icon icon={play} />
  <Icon icon={search} />
  <Icon icon={settings} />
  <Icon icon={user} />
  <Icon icon={bell} />
</Box>;
```

### Kích thước

<tv-preview name="component/icon/sizes"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={heart} size="sm" />
  <Icon icon={heart} size="md" />
  <Icon icon={heart} size="lg" />
  <Icon icon={heart} size={96} />
</Box>;
```

### Màu

`tone` chọn một màu của theme: `"muted"` cho icon phụ, `"danger"`, `"success"`, `"warning"`, `"info"`, `"primary"` hoặc `"secondary"`. `color` đặt màu bất kỳ. `fill` tô kín cả hình; `strokeWidth` đặt độ dày nét, theo đơn vị 24 của icon:

<tv-preview name="component/icon/colors"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={heart} size="lg" />
  <Icon icon={heart} size="lg" tone="muted" />
  <Icon icon={heart} size="lg" tone="danger" fill />
  <Icon icon={heart} size="lg" tone="success" />
  <Icon icon={heart} size="lg" tone="warning" />
  <Icon icon={heart} size="lg" tone="info" />
  <Icon icon={heart} size="lg" color="#ec4899ff" strokeWidth={3} />
</Box>;
```

### Đánh giá bằng sao

Sao tô kín và sao viền thể hiện điểm số; `starHalf` vẽ nửa ngôi sao:

<tv-preview name="component/icon/rating"></tv-preview>

```tsx
<Box direction="row" gap={8}>
  <Icon icon={star} size="lg" tone="warning" fill />
  <Icon icon={star} size="lg" tone="warning" fill />
  <Icon icon={star} size="lg" tone="warning" fill />
  <Icon icon={starHalf} size="lg" tone="warning" fill />
  <Icon icon={star} size="lg" tone="muted" />
</Box>;
```

### Xoay và quay

`rotation` xoay icon, tính bằng radian, theo chiều kim đồng hồ: một chevron dùng cho cả bốn hướng. `spin` quay liên tục, mỗi giây một vòng (hoặc theo số mili giây bạn đưa): một chỉ báo đang tải.

<tv-preview name="component/icon/rotation"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={chevronRight} size="lg" />
  <Icon icon={chevronRight} size="lg" rotation={Math.PI / 2} />
  <Icon icon={chevronRight} size="lg" rotation={Math.PI} />
  <Icon icon={loaderCircle} size="lg" tone="muted" spin />
</Box>;
```

### Icon của riêng bạn

`icon` nhận bất kỳ `{ body, viewBox? }` nào: các phần tử SVG của một icon nét trên lưới 24 (hoặc `viewBox`), nên icon của bạn đứng cạnh bộ icon rất hợp. `svg` vẽ một tài liệu SVG hoàn chỉnh với màu của chính nó; `src` vẽ một file ảnh, như logo kênh. Cả hai giữ màu gốc trừ khi bạn đặt `color`:

<tv-preview name="component/icon/custom"></tv-preview>

```tsx
const verifiedSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#22c55e"/><path d="M7 12l3 3 7-7" stroke="#fff" stroke-width="2.5" fill="none"/></svg>';
const tvIcon = {
  body: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 18v2M16 18v2"/>',
};

<Box direction="row" gap={40} align="center">
  <Icon svg={verifiedSvg} size="lg" />
  <Icon icon={tvIcon} size="lg" />
  <Icon src="/images/logo.png" size={96} />
</Box>;
```

### Trong nút

Icon nằm được trong bất kỳ focusable nào: cạnh chữ của một nút, hoặc đứng một mình. Một nút chỉ có icon cần `label`, là thứ trình đọc màn hình sẽ đọc:

<tv-preview name="component/icon/inButtons"></tv-preview>

```tsx
// look: a row with padding, the theme's radius and a focus ring; iconButton: the same, 64 square.
const [liked, setLiked] = createSignal(false);

<List autofocus>
  <Focusable label="Play" style={look}>
    <Icon icon={play} fill />
    <Text fontSize={30}>Play</Text>
  </Focusable>
  <Focusable
    label={liked() ? "Unlike" : "Like"}
    onPress={() => setLiked(!liked())}
    style={iconButton}
  >
    <Icon icon={heart} fill={liked()} tone={liked() ? "danger" : undefined} />
  </Focusable>
  <Focusable label="Search" style={iconButton}>
    <Icon icon={search} />
  </Focusable>
</List>;
```

`prefix` và `suffix` của [Input](/components/input) cũng nhận icon: `<Input prefix={<Icon icon={search} tone="muted" />} />`.

### Bộ icon

`@tv-ui/component/icons` (giống `@tv-ui/base/icons` và `@tv-ui/core/icons`) chứa 108 icon nét cho app TV, chuyển thể từ [Lucide](https://lucide.dev) (giấy phép ISC):

<tv-preview name="component/icon/set"></tv-preview>

- **Phát:** `play`, `pause`, `skipForward`, `skipBack`, `rewind`, `fastForward`, `square`, `circle`, `volume2`, `volume1`, `volumeX`, `captions`, `repeat`, `shuffle`, `maximize`, `minimize`, `cast`, `headphones`.
- **Điều hướng:** `chevronLeft`, `chevronRight`, `chevronUp`, `chevronDown`, `arrowLeft`, `arrowRight`, `arrowUp`, `arrowDown`, `house`, `menu`, `ellipsis`, `ellipsisVertical`, `list`, `layoutGrid`, `filter`, `slidersHorizontal`, `search`, `settings`.
- **Hành động:** `check`, `x`, `plus`, `minus`, `pencil`, `trash2`, `download`, `upload`, `share2`, `link`, `externalLink`, `refreshCw`, `rotateCw`, `logOut`, `power`.
- **Người và mạng xã hội:** `user`, `users`, `userRound`, `circleUser`, `heart`, `star`, `starHalf`, `thumbsUp`, `thumbsDown`, `bookmark`, `bell`, `mail`, `messageCircle`, `inbox`.
- **Trạng thái:** `info`, `circleAlert`, `triangleAlert`, `circleCheck`, `circleX`, `circleHelp`, `badgeCheck`, `loaderCircle`, `lock`, `lockOpen`, `eye`, `eyeOff`, `shieldCheck`, `wifi`, `wifiOff`, `bluetooth`.
- **Media và đồ vật:** `tv`, `film`, `clapperboard`, `music`, `mic`, `radio`, `gamepad2`, `image`, `camera`, `monitor`, `smartphone`, `globe`, `calendar`, `clock`, `mapPin`, `car`, `tag`, `sun`, `moon`, `flame`, `trophy`, `crown`, `sparkles`, `zap`.
- **Bàn phím:** `arrowUpFromLine` (Shift), `space`, `deleteLeft` (Xoá), các phím của bố cục lưới trong [Keyboard](/components/keyboard).

## Props

Mọi prop của [Icon base](/base/icon), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `icon` | `IconData` | | Một icon vector: một icon trong bộ, hoặc `{ body, viewBox? }` của riêng bạn. |
| `svg` | `string` | | Một tài liệu SVG hoàn chỉnh, vẽ với màu của chính nó. |
| `src` | `string` | | Địa chỉ của một file ảnh. |
| `size` | `"sm" \| "md" \| "lg" \| number` | `"md"` | 24, 32 hoặc 48 pixel, hoặc kích thước bất kỳ. |
| `tone` | `Tone \| "muted"` | | Một màu của theme. |
| `color` | `Color` | `colors.foreground` | Màu bất kỳ; thắng `tone`. |
| `fill` | `boolean` | `false` | Tô kín hình (với `icon`). |
| `strokeWidth` | `number` | `2` | Độ dày nét theo đơn vị của icon (với `icon`). |
| `rotation` | `number` | `0` | Radian, theo chiều kim đồng hồ. |
| `spin` | `boolean \| number` | `false` | Quay liên tục: `true` là mỗi giây một vòng, một số là số mili giây mỗi vòng. Chỉ đọc một lần. |
| `label` | `string` | | Ý nghĩa của icon, cho label của bạn. |

`Tone` là `"primary" | "secondary" | "danger" | "success" | "warning" | "info"`.

## Focus và phím remote

Icon không nhận focus. Đặt nó trong một focusable, như trong [Trong nút](#trong-nút).

## Chuột và con trỏ

Icon không nhận input con trỏ; focusable bao quanh nó nhận.

## Trợ năng

Icon không được đọc. Một nút chỉ có icon phải có `label` (`"Search"`, `"Like"`), và một nút có icon thay đổi (trái tim đã thả) đổi label theo. Icon trang trí cạnh chữ không cần gì.

## Adapter

`Icon` vẽ SVG của nó như một ảnh qua host component `Image` tuỳ chọn của adapter, tô bằng màu của node; với `@tv-ui/adapter-solidtv` hãy thêm module `image` (`createRendererWith([image])`). Renderer raster hoá SVG ở đúng kích thước được vẽ, nên icon sắc nét ở mọi kích thước. Không có module, icon là một box rỗng bằng kích thước của nó. Việc quay dùng transition rotation của adapter.

## Theme token

`colors.foreground` (mặc định), `mutedForeground` (`tone="muted"`), `primary`, `secondaryForeground`, `destructive`, và `success`, `warning`, `info` khi theme có.
