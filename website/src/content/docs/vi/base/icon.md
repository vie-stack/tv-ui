---
title: Icon
description: Icon vector, SVG hoặc ảnh không style, vẽ theo kích thước và được tô màu.
group: Base
order: 41
---

`Icon` vẽ một icon vector một màu (hoặc một SVG hay ảnh của bạn) ở kích thước `size`, màu `color`. Icon được raster hoá một lần màu trắng rồi tô màu, nên đổi màu, chẳng hạn khi focus, không tốn thêm ảnh mới. Nó có thể xoay (`rotation`) và quay liên tục (`spin`).

## Import

```tsx
import { Icon } from "@tv-ui/base";
import { heart, play } from "@tv-ui/base/icons";
```

`@tv-ui/base/icons` chứa 108 icon của kit, mỗi icon một export riêng, nên app chỉ mang theo những icon nó import; xem [Icon](/components/icon#bộ-icon) có style để biết danh sách. Icon vẽ qua module image của adapter (xem [Adapter](#adapter)).

## Cách dùng

<tv-preview name="base/icon/usage"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={play} size={48} />
  <Icon icon={heart} size={48} color="#ef4444ff" fill />
  <Icon icon={star} size={48} color="#facc15ff" strokeWidth={1.5} />
  <Icon icon={loaderCircle} size={48} color="#a3a3a3ff" spin={800} />
</Box>;
```

### Icon của riêng bạn

Một icon là `IconData`: `{ body, viewBox? }`, các phần tử SVG của một icon nét trên hình vuông 24 đơn vị (hoặc `viewBox`). `iconSvg(icon, options)` từ `@tv-ui/core` biến nó thành một tài liệu SVG hoàn chỉnh, và `svgDataUrl(svg)` thành một địa chỉ, cho renderer của riêng bạn.

```tsx
const subtitles: IconData = {
  body: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 15h4M15 15h2"/>',
};

<Icon icon={subtitles} size={48} />;
```

`svg` vẽ một tài liệu SVG như nguyên bản, với màu của chính nó; `src` vẽ một file ảnh. Cả hai giữ màu gốc trừ khi đặt `color`.

## Props

Mọi prop của [Box](/base/host#box) trừ `children` và `color`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `icon` | `IconData` | | Một icon vector. |
| `svg` | `string` | | Một tài liệu SVG hoàn chỉnh. |
| `src` | `string` | | Địa chỉ của một file ảnh. |
| `size` | `number` | `24` | Rộng và cao, tính bằng pixel. |
| `color` | `Color` | trắng | Màu của icon (một tint). |
| `fill` | `boolean` | `false` | Tô kín cả hình (với `icon`). |
| `strokeWidth` | `number` | `2` | Độ dày nét theo đơn vị của icon (với `icon`). |
| `rotation` | `number` | `0` | Radian, theo chiều kim đồng hồ. |
| `spin` | `boolean \| number` | `false` | Quay liên tục: mỗi giây một vòng, hoặc theo số mili giây đưa vào. Chỉ đọc một lần. |
| `label` | `string` | | Ý nghĩa của nó, cho label của bạn. |

## Focus và phím remote

Không có: icon không nhận focus.

## Chuột và con trỏ

Tự nó không có.

## Trợ năng

Icon không được đọc. Một nút chỉ có icon cần `label` của riêng nó.

## Adapter

`Icon` vẽ qua component `Image` tuỳ chọn của host contract với `svg` được bật và màu làm tint, và quay bằng transition `rotation` (thuộc [Box](/base/host#box) từ bản này). Với `@tv-ui/adapter-solidtv`, hãy thêm module `image`; renderer raster hoá SVG ở kích thước được vẽ, nên nó luôn sắc nét. Không hỗ trợ ảnh, icon là một box rỗng bằng kích thước của nó.

## Theme token

Không có. [Icon](/components/icon) có style đọc theme.
