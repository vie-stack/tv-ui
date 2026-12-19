---
title: Backdrop
description: Một tấm kính mờ, những gì vẽ phía sau một box, được làm mờ, với màu phủ của theme bên trên.
group: Component
order: 74
---

Vẽ một box thành bản làm mờ của những gì vẽ phía sau nó, với một màu phủ trộn lên trên: một menu hay một sheet nằm trên một trang đang chuyển động mà vẫn dễ đọc. Theme cho độ mờ, màu phủ và màu nền đặc mà box vẽ khi không làm mờ được.

## Import

```tsx
import { Backdrop } from "@tv-ui/component";
// or the subpath alone:
import { Backdrop } from "@tv-ui/component/backdrop";
```

Thêm extension `backdrop` của adapter vào ứng dụng: `startSolidTV({ add: [backdrop] })`, với `backdrop` từ `@tv-ui/adapter-solidtv/backdrop` (hoặc `startVieStack` và `@tv-ui/adapter-viestack/backdrop`). Không có nó, `Backdrop` vẽ màu nền đặc.

## Cách dùng

<tv-preview name="component/backdrop/usage"></tv-preview>

```tsx
<Box width={1200} height={480}>
  <PosterRow />
  {/* Behind the panel's content: a sibling drawn before it. */}
  <Backdrop width={420} height={480} radius={theme.radius.lg} />
  <Box width={420} height={480} direction="column" padding={32} gap={16}>
    <Button autofocus>Home</Button>
    <Button>Search</Button>
  </Box>
</Box>;
```

Đặt nội dung lên trên nó bằng một box anh em vẽ sau nó: những gì vẽ trên backdrop đều sắc nét, và không làm việc làm mờ tốn thêm gì.

## Props

Mọi prop của [Box](/base/host#box) trừ `children`, và:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `blur` | `number` | `backdrop.blur` của theme, nếu không có thì 28 | Độ mờ tính bằng pixel của stage: độ lệch chuẩn của Gaussian, như CSS `blur()` nhận. |
| `tint` | `Color` | `backdrop.tint` của theme, nếu không có thì `surface` ở 65% | Trộn lên trên phần làm mờ; alpha của nó là trộn bao nhiêu. |
| `color` | `Color` | `surface` | Màu box vẽ khi không có phần làm mờ: khi tắt, khi GPU không làm được, khi adapter không có extension. |
| `enabled` | `boolean` | `true` | Vẽ phần làm mờ, hoặc `color`. Tắt nó ở nơi tốn quá nhiều: TV. |
| `onActive` | `(active, fallback) => void` | | Phần làm mờ có đang được vẽ hay không, khi đã biết và mỗi lần thay đổi; `fallback` nói vì sao không, vĩnh viễn: `"unsupported"` (không có texture để vẽ vào, hoặc không có extension), `"slow"` (những lần làm mờ đầu tiên mất hơn 8 ms). |

## Theme

Token tùy chọn `backdrop` của theme: `{ blur?, tint?, scrim? }`. `scrim` là phần còn giữ lại của `colors.overlay` khi một rail mở trên trang đang được làm mờ (mặc định 0,5; xem [Nav Layout](/blocks/nav-layout#rail-phủ-lên-trang)). Cho mỗi theme một màu phủ riêng: theme tối thì tối hơn, theme sáng thì sáng hơn, khoảng 60 đến 70% `surface` của nó.

## Chi phí

- Phần làm mờ chỉ được vẽ lại khi những gì vẽ phía sau box thay đổi (một thứ bên dưới di chuyển hoặc đổi, một danh sách cuộn bên dưới), hoặc khi box di chuyển hay đổi kích thước; khi không có gì phía sau thay đổi, nó chỉ tốn một box có texture. Những gì vẽ trên nó không bao giờ khiến nó làm mờ lại.
- Các texture đều nhỏ: việc làm mờ chạy ở một phần tư bước của nó hoặc nhỏ hơn (một panel rộng 360 với độ mờ mặc định rộng 90 texel trên stage 1920).
- Ứng dụng không import `Backdrop` và extension thì không mang chút nào của cả hai.

## Khi nào nó lùi về màu đặc

Box vẽ `color` thay vào, vĩnh viễn, khi GPU không vẽ được vào texture, khi ba lần làm mờ đầu tiên đều mất hơn 8 ms, hoặc với `subpixel` của `@js-stack/renderer`. Trên TV, truyền `enabled={false}`: GPU của TV trình chiếu canvas thay đổi đủ chậm để việc làm mờ không đáng ở đó.

Trên `@tv-ui/adapter-viestack` các quad phía sau box được vẽ lại vào một texture nhỏ trước khung hình; trên `@tv-ui/adapter-solidtv` phần canvas dưới box được sao chép ngay lúc box được vẽ, rồi giảm một nửa cho đến khi đủ nhỏ. Cả hai cho cùng một hình.
