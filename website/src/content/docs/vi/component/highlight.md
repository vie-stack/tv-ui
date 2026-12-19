---
title: Highlight
description: Ghi chú nổi bật cho văn bản có style với bảy kiểu — highlight, circle, box, bracket, crossed-off, strike-through và underline.
group: Component
order: 74
---

`Highlight` vẽ ghi chú trực quan quanh hoặc đè lên văn bản (hoặc bất kỳ phần tử nào) bằng màu sắc, kiểu chữ, bo góc và chuyển động của theme. Component hỗ trợ đủ bảy kiểu — `"highlight"`, `"circle"`, `"box"`, `"bracket"`, `"crossed-off"`, `"strike-through"` và `"underline"` — với hiệu ứng vẽ dần tuỳ chọn, tự dừng khi vẽ xong và tôn trọng chế độ giảm chuyển động. Được xây dựng trên [Highlight](/base/highlight) của base.

## Import

```tsx
import { Highlight } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/highlight/usage"></tv-preview>

```tsx
<Highlight type="highlight">Highlight</Highlight>
<Highlight type="circle" tone="warning">
  Circle
</Highlight>
<Highlight type="box" tone="info">
  Box
</Highlight>
<Highlight type="bracket" tone="success">
  Bracket
</Highlight>
<Highlight type="crossed-off" tone="danger">
  Crossed-off
</Highlight>
<Highlight type="strike-through" tone="danger">
  Strike-through
</Highlight>
<Highlight type="underline">Underline</Highlight>
```

### Nằm cùng dòng với văn bản

Phần đệm mặc định đối xứng theo chiều dọc, nên `Highlight` đặt trong hàng căn giữa sẽ thẳng hàng với `Text` bên cạnh:

<tv-preview name="component/highlight/inline"></tv-preview>

```tsx
<Box direction="row" align="center" gap={10}>
  <Text fontSize={30} lineHeight={40}>
    Watch the
  </Text>
  <Highlight type="circle" tone="warning">
    premiere
  </Highlight>
  <Text fontSize={30} lineHeight={40}>
    tonight in
  </Text>
  <Highlight type="underline">4K HDR</Highlight>
</Box>;
```

### Chọn phía cho dấu ngoặc

Với `type="bracket"`, chọn `"both"` (mặc định), `"left"` hoặc `"right"` qua `brackets`:

<tv-preview name="component/highlight/brackets"></tv-preview>

```tsx
<Highlight type="bracket" brackets="both">
  Both sides
</Highlight>
<Highlight type="bracket" brackets="left" tone="success">
  Left only
</Highlight>
<Highlight type="bracket" brackets="right" tone="warning">
  Right only
</Highlight>
```

### Kích thước và sắc thái

<tv-preview name="component/highlight/sizes"></tv-preview>

```tsx
<Highlight type="underline" size="sm">
  Small
</Highlight>
<Highlight type="box" size="md" tone="info">
  Medium
</Highlight>
<Highlight type="circle" size="lg" tone="warning">
  Large
</Highlight>
```

### Điều khiển và hiệu ứng vẽ dần

Bật tắt `active` để hiện hoặc ẩn ghi chú; tạo độ trễ lần lượt với `delay` và `duration`. Bấm OK trên nút để xem lại hiệu ứng:

<tv-preview name="component/highlight/interactive"></tv-preview>

```tsx
<Highlight type="highlight" active={active()} duration={400} delay={0}>
  New
</Highlight>
<Highlight
  type="circle"
  tone="warning"
  active={active()}
  duration={500}
  delay={150}
>
  Featured
</Highlight>
<Highlight
  type="underline"
  tone="success"
  active={active()}
  duration={400}
  delay={300}
>
  Top Pick
</Highlight>
```

## Props

Nhận mọi prop của [Highlight base](/base/highlight#props) trừ `fontFamily`, `fontSize` và `lineHeight`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string \| Element` | bắt buộc | Văn bản thường (đo bằng `measureText`) hoặc phần tử tuỳ chỉnh (đo từ layout). |
| `type` | `"highlight" \| "circle" \| "box" \| "bracket" \| "crossed-off" \| "strike-through" \| "underline"` | `"highlight"` | Kiểu ghi chú. |
| `brackets` | `"left" \| "right" \| "both"` | `"both"` | Phía vẽ dấu ngoặc khi `type="bracket"`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ từ `theme.typography`. |
| `tone` | `"primary" \| "secondary" \| "danger" \| "success" \| "warning" \| "info"` | | Màu ngữ nghĩa từ `theme.colors`. Mặc định `colors.ring` (35% alpha cho `"highlight"`). Bị bỏ qua khi đặt `color`. |
| `color` | `Color` | từ `tone` hoặc `colors.ring` | Màu nền tô hoặc nét vẽ tuỳ chỉnh. |
| `textColor` | `Color` | `colors.foreground` | Màu chữ khi `children` là văn bản thường. |
| `strokeWidth` | `number` | `3` (hoặc `borderWidth + 1`) | Độ dày nét tính bằng pixel stage cho các kiểu nét vẽ. |
| `padding` | `number \| [v, h] \| [t, r, b, l]` | theo `type` | Khoảng đệm quanh nội dung được đánh dấu. |
| `radius` | `number` | `radius.sm` | Bo góc cho nền `"highlight"` và viền `"box"`. |
| `active` | `boolean` | `true` | Hiện hoặc ẩn ghi chú. |
| `animated` | `boolean` | `true` | Chạy hiệu ứng vẽ dần khi `active` bật; `false` vẽ ngay lập tức. |
| `duration` | `number` | `motion.duration * 2` | Thời gian vẽ dần, tính bằng mili giây. |
| `delay` | `number` | `0` | Độ trễ trước khi bắt đầu vẽ, tính bằng mili giây. |
| `easing` | `Easing` | `motion.easing` | Đường cong easing cho hiệu ứng vẽ dần. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| `active` (mặc định) | Ghi chú được vẽ quanh hoặc đè lên chữ; `"highlight"` nằm sau chữ ở độ mờ 35% để chữ `colors.foreground` luôn dễ đọc ở cả hai theme. |
| `active={false}` | Chỉ hiển thị văn bản hoặc phần tử gốc, không có ghi chú. |
| giảm chuyển động, `animated={false}` | Hiển thị trọn vẹn ngay lập tức, không chạy vòng lặp khung hình. |

## Focus và phím remote

Highlight không nhận focus và không xử lý phím. Đặt nó bên trong hoặc cạnh một điều khiển có thể focus khi văn bản gắn với hành động.

## Chuột và con trỏ

Không xử lý con trỏ: hover và click đi xuyên qua.

## Trợ năng

- Không chỉ dựa vào màu sắc hay kiểu nét để truyền đạt ý nghĩa (hãy đặt giá cũ bị gạch cạnh giá mới, hoặc bổ sung trạng thái vào nhãn xung quanh).
- Khi giảm chuyển động bật (`motion.reduced` hoặc cài đặt của nền tảng), ghi chú hiện ra ngay không chạy hiệu ứng.

## Adapter

Chạy trên mọi adapter (`@tv-ui/adapter-solidtv` và `@tv-ui/adapter-viestack`). `"highlight"`, `"box"`, `"bracket"`, `"strike-through"` và `"underline"` chỉ dùng các box thông thường. `"circle"` và `"crossed-off"` vẽ SVG sắc nét theo tỉ lệ điểm ảnh qua `HostImage` khi cài extension `image` của adapter, và tự hạ về khung bo tròn hoặc gạch ngang khi không có.

## Theme token

`colors.foreground`, `ring`, `primary`, `secondary`, `destructive`, `success`, `warning`, `info`; `typography.fontFamily`, `sm`, `md`, `lg`; `radius.sm`; `borderWidth`; `motion.duration`, `easing`, `reduced`.
