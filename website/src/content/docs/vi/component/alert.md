---
title: Alert
description: Một alert có style với năm variant, có tiêu đề, action, nút đóng, dạng banner và tự đóng.
group: Component
order: 30
---

`Alert` là một alert có style: một tin nhắn có khung, với icon theo màu của variant, tiêu đề tùy chọn, các nút và một nút đóng. Nó được đọc khi xuất hiện; Back trên một nút của nó sẽ đóng nó; với `duration` nó tự đóng. `banner` biến nó thành một dải ngang hết chiều rộng, cho một tin nhắn về toàn bộ dịch vụ. Nó được xây trên [Alert base](/base/alert).

## Import

```tsx
import { Alert, alertColor, type AlertVariant } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/alert/usage"></tv-preview>

```tsx
<Alert variant="info" title="New episodes">
  Season 2 of The Expanse is now available.
</Alert>;
```

### Variant

`default` trung tính. `info`, `success`, `warning` và `error` tô màu khung và icon, và đọc từ của variant trước tiên (`"Warning: …"`):

<tv-preview name="component/alert/variants"></tv-preview>

```tsx
<Alert>Downloads continue while the TV is off.</Alert>
<Alert variant="info">Subtitles are available in 12 languages.</Alert>
<Alert variant="success">Your profile was saved.</Alert>
<Alert variant="warning">Storage almost full.</Alert>
<Alert variant="error">Could not connect to the server.</Alert>
```

### Có tiêu đề

Tiêu đề được vẽ lớn hơn; tin nhắn bên dưới dùng màu mờ:

<tv-preview name="component/alert/title"></tv-preview>

```tsx
<Alert variant="warning" title="Storage almost full">
  Free up space to keep recording your shows.
</Alert>;
```

### Action và nút đóng

`actions` thêm các nút dưới tin nhắn, và `closable` thêm một nút × ở cuối. Chúng tạo thành một hàng focus. `autofocus` focus nút đầu tiên khi alert xuất hiện, cho một alert mà người dùng phải trả lời. Back trên bất kỳ nút nào sẽ đóng alert. Bấm OK trên một nút hoặc Back, rồi Show again:

<tv-preview name="component/alert/actions"></tv-preview>

```tsx
<Alert
  open={open()}
  onOpenChange={setOpen}
  variant="error"
  title="Payment failed"
  actions={[
    { label: "Retry", onPress: retry, closes: true },
    { label: "Update card", onPress: editCard, closes: true },
  ]}
  closable
  autofocus
>
  Check your card details, or use another card.
</Alert>;
```

### Banner

`banner` vẽ một dòng được tô màu, mặc định rộng 1600 pixel, không bo góc và không tiêu đề (tiêu đề vẫn được đọc). Các nút của nó nằm ở cuối dòng:

<tv-preview name="component/alert/banner"></tv-preview>

```tsx
<Alert
  banner
  variant="info"
  actions={[{ label: "Details", onPress: openDetails }]}
  closable
  autofocus
>
  Service maintenance tonight from 2:00 to 4:00.
</Alert>;
```

### Tự đóng

`duration` đóng alert sau ngần ấy mili giây. Việc đếm ngược tạm dừng khi một nút của nó có focus hoặc con trỏ. Bấm Add to list, rồi di chuyển tới Undo hoặc đi chỗ khác:

<tv-preview name="component/alert/duration"></tv-preview>

```tsx
<Alert
  open={open()}
  onOpenChange={setOpen}
  variant="success"
  duration={4000}
  actions={[{ label: "Undo", onPress: undo, closes: true }]}
  width={720}
>
  Added to your list.
</Alert>;
```

### Kích thước

`sm`, `md` (mặc định) và `lg` lấy cỡ chữ và padding từ thang của theme:

<tv-preview name="component/alert/sizes"></tv-preview>

```tsx
<Alert size="sm" variant="info" title="Small">
  For a side panel.
</Alert>
<Alert size="md" variant="info" title="Medium">
  The default.
</Alert>
<Alert size="lg" variant="info" title="Large">
  For a message across the screen.
</Alert>
```

### Icon

`icon` thay ký tự của variant bằng một ký tự khác (vẽ trong cùng vòng tròn), bằng bất kỳ phần tử nào, hoặc bỏ hẳn (`false`):

<tv-preview name="component/alert/icons"></tv-preview>

```tsx
<Alert variant="success" icon="°">
  The temperature sensor is connected.
</Alert>
<Alert variant="success" icon={false}>
  No icon: the frame's color carries the variant.
</Alert>
```

## Props

Mọi prop của [Alert base](/base/alert#props) trừ `children`, `color`, `style`, `direction` và `label`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `variant` | `"default" \| "info" \| "success" \| "warning" \| "error"` | `"default"` | Tô màu khung và icon. `error` là assertive. |
| `title` | `string` | | Một tiêu đề ngắn. Không hiện trong banner, vẫn được đọc. Theo độ đậm heading của theme (`typography.weight.heading`). |
| `children` | `string \| Element` | | Tin nhắn. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ và khoảng cách. |
| `banner` | `boolean` | `false` | Một dải được tô màu hết chiều rộng. |
| `icon` | `string \| Element \| false` | của variant | Một ký tự trong vòng tròn màu, một phần tử, hoặc không có. |
| `actions` | `{ label, onPress?, closes? }[]` | | Các nút sau tin nhắn. `closes` đóng alert sau `onPress`. |
| `closable` | `boolean` | `false` | Một nút đóng (×) ở cuối. |
| `closeLabel` | `string` | `"Close"` | Tên của nút đóng. |
| `autofocus` | `boolean` | `false` | Focus nút đầu tiên khi alert xuất hiện. |
| `label` | `string` | variant, tiêu đề và tin nhắn | Thứ được đọc khi nó xuất hiện. |
| `width` | `number` | `960`, `1600` cho banner | Chiều rộng. |

`alertColor(theme, variant)` trả về màu của một variant từ theme, cho giao diện của riêng bạn.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| `default` | `colors.surface` với khung `colors.border`, không icon. |
| `info` / `success` / `warning` / `error` | Khung và vòng tròn icon theo màu của variant. |
| banner | Màu của variant ở 16%, không khung, không bo góc. |
| nút có focus | Viền `focus.ringWidth` màu `colors.ring`, không phóng to (bật lại: xem [Theme](/components/theme)). |
| đóng | Không vẽ gì. |

## Focus và phím remote

- Alert không nhận focus; các nút của nó nhận. Bỏ `autofocus` với một tin nhắn thoáng qua, để focus ở lại chỗ người dùng đang ở.
- Trái và Phải di chuyển giữa các nút; OK bấm một nút.
- Back hoặc Escape trên một nút đóng alert, trừ khi `dismissible={false}`.
- Khi một alert đang giữ focus đóng lại, hãy chuyển focus về chỗ hợp lý.

## Chuột và con trỏ

Hover vào một nút sẽ đánh dấu nó và, với `hover` của adapter, tạm dừng đếm ngược; click hoặc chạm sẽ chuyển focus tới nó và bấm nó. Phần còn lại của alert bỏ qua con trỏ.

## Trợ năng

- Được đọc khi xuất hiện: từ của variant, tiêu đề và tin nhắn dạng chữ (`"Error: Payment failed. Check your card details."`). Truyền `label` khi tin nhắn là một phần tử.
- `error` ngắt lời trình đọc màn hình (`assertive`); các variant khác chờ tới lượt.
- Variant được thể hiện qua lời và icon, không chỉ qua màu.
- Cho alert tự đóng 4 giây trở lên; việc đếm ngược chờ khi người dùng ở trên các nút của nó.

## Adapter

Hoạt động trên mọi adapter: box, text, nút, announcer và timer.

## Theme token

`colors.surface`, `border`, `foreground`, `mutedForeground`, `background` (ký tự của icon), `muted` (icon của alert mặc định), `info`, `success`, `warning`, `destructive` (các variant), `secondary`, `secondaryForeground`, `ring` (các nút); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.md`, `full`; `focus.scale`, `ringWidth`; `motion.duration`, `easing`.

`info`, `success` và `warning` là các màu tùy chọn của theme. Khi không có, alert dùng màu xanh dương, xanh lá và hổ phách của riêng nó, đậm hơn trên `background` sáng.
