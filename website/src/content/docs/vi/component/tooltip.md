---
title: Tooltip
description: Một nhãn có style hiện cạnh nút đang có focus sau một lúc chờ ngắn, để nói nút đó làm gì.
group: Component
order: 30
---

`Tooltip` gọi tên việc một nút làm khi riêng nút đó không nói được: một biểu tượng trên thanh công cụ của trình phát, một huy hiệu, một điều khiển cần một chữ để hiểu. Nó hiện cạnh nút nửa giây sau khi nút nhận focus, và biến mất khi focus đi chỗ khác. Bản thân nó không bao giờ nhận focus, nên remote vẫn di chuyển như thể nó không có ở đó. Nó được xây dựng trên [Tooltip](/base/tooltip) của base, với màu đảo ngược: màu chữ chính của theme làm màu nền và màu nền của theme làm màu chữ.

Trên TV, focus đóng vai trò của việc rê chuột trên máy tính: tooltip đi theo focus, dù focus được chuyển bằng D-pad, một cú click hay một cú chạm.

## Import

```tsx
import { Tooltip } from "@tv-ui/component";
```

## Cách dùng

Bọc nút lại; `content` là văn bản:

<tv-preview name="component/tooltip/usage"></tv-preview>

```tsx
<Tooltip content="Add to my list">
  <Button>+ My list</Button>
</Tooltip>;
```

### Nút biểu tượng

Tooltip là cách một nút biểu tượng cho biết nó làm gì. Hãy đặt cho nút cùng một `label`, là điều trình đọc màn hình đọc lên:

<tv-preview name="component/tooltip/toolbar"></tv-preview>

```tsx
<List gap={24}>
  <Tooltip content="Back 10 seconds">
    <IconButton glyph="<" label="Back 10 seconds" />
  </Tooltip>
  <Tooltip content="Pause">
    <IconButton glyph="=" label="Pause" />
  </Tooltip>
  <Tooltip content="Forward 10 seconds">
    <IconButton glyph=">" label="Forward 10 seconds" />
  </Tooltip>
</List>;
```

Khi đi dọc hàng, tooltip đầu tiên phải chờ, còn các tooltip tiếp theo hiện ngay: khi một tooltip đã hiện, tooltip khác trong vòng `skipDelay` (300 ms) bỏ qua lúc chờ.

### Vị trí

`side` mặc định là `"top"`; `"bottom"`, `"left"` và `"right"` cũng dùng được, và `align` căn nó (mặc định `"center"`). Nó lật sang phía bên kia khi không đủ chỗ và luôn ở trong màn hình:

<tv-preview name="component/tooltip/placement"></tv-preview>

```tsx
<List gap={48}>
  {(["top", "bottom", "left", "right"] as const).map((side) => (
    <Tooltip content={`side="${side}"`} side={side}>
      <Button variant="secondary">{side}</Button>
    </Tooltip>
  ))}
</List>;
```

### Phím tắt

Một văn bản vừa một dòng nằm giữa bong bóng. `shortcut` hiện một phím trên remote hoặc phím tắt bàn phím làm cùng việc đó, trong một ô nhỏ ở cuối bong bóng, sau văn bản:

<tv-preview name="component/tooltip/shortcut"></tv-preview>

```tsx
<List gap={24}>
  <Tooltip content="Search" shortcut="S">
    <IconButton glyph="?" label="Search" />
  </Tooltip>
  <Tooltip content="Subtitles" shortcut="CC">
    <IconButton glyph="T" label="Subtitles" />
  </Tooltip>
</List>;
```

### Văn bản dài

Tooltip vừa với văn bản của nó tới `maxWidth` (560), rồi xuống dòng. Hãy giữ nó ngắn: tooltip được đọc từ bên kia phòng, và biến mất khi focus di chuyển:

<tv-preview name="component/tooltip/long"></tv-preview>

```tsx
<Tooltip
  maxWidth={480}
  side="bottom"
  content="Downloads are kept for 30 days, or 48 hours after you start watching, whichever comes first."
>
  <Button>Download</Button>
</Tooltip>;
```

### Nội dung tùy chỉnh

`content` có thể là bất kỳ element nào; hãy cho nó một `width`, và một `announcement` cho điều cần đọc lên:

<tv-preview name="component/tooltip/custom"></tv-preview>

```tsx
const theme = useTheme();

<Tooltip
  width={420}
  announcement="4K, Dolby Vision, Dolby Atmos"
  content={
    <Box direction="column" gap={4}>
      <Text color={theme.colors.background}>Best quality available</Text>
      <Text color={theme.colors.mutedForeground}>
        4K · Dolby Vision · Dolby Atmos
      </Text>
    </Box>
  }
>
  <Button variant="secondary">4K</Button>
</Tooltip>;
```

### Thời gian

`delay` là thời gian chờ trước khi nó hiện (500 ms), `closeDelay` là trước khi nó biến mất sau khi focus đã rời đi (150 ms), `skipDelay` là khoảng thời gian mà tooltip tiếp theo hiện ngay (300 ms). `disabled` tắt nó:

<tv-preview name="component/tooltip/timing"></tv-preview>

```tsx
<List gap={24}>
  <Tooltip content="Shows at once" delay={0}>
    <Button variant="secondary">delay 0</Button>
  </Tooltip>
  <Tooltip content="Waits a second and a half" delay={1500}>
    <Button variant="secondary">delay 1500</Button>
  </Tooltip>
  <Tooltip content="Never shows" disabled>
    <Button variant="secondary">disabled</Button>
  </Tooltip>
</List>;
```

## Props

Mọi prop của [Tooltip base](/base/tooltip#props) đều được nhận trừ `bubble` (giao diện lấy từ theme), với những bổ sung sau:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `content` | `Element \| string` | | Bắt buộc: điều nó nói. |
| `children` | `Element` | | Thứ mà nó dành cho: một hoặc nhiều thứ nhận focus. |
| `shortcut` | `string` | | Một phím làm cùng việc đó, trong một ô nhỏ sau văn bản. |
| `maxWidth` | `number` | `560` | Độ rộng tối đa; văn bản dài hơn sẽ xuống dòng. |
| `width` | `number` | vừa văn bản | Một chiều rộng cố định. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Phía mà nó hiện ra. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Cách nó căn với nút. |
| `offset` | `number` | `12` | Khoảng cách tới nút. |
| `margin` | `number` | `24` | Khoảng trống giữ với các cạnh màn hình. |
| `delay` | `number` | `500` | Số mili giây có focus trước khi nó hiện. |
| `closeDelay` | `number` | `150` | Số mili giây trước khi nó biến mất sau khi focus đã rời đi. |
| `skipDelay` | `number` | `300` | Sau khi một tooltip đóng, tooltip tiếp theo hiện ngay trong khoảng này. |
| `announcement` | `string \| false` | văn bản | Điều nó nói với trình đọc màn hình; `false` để không nói gì. |
| `disabled` | `boolean` | `false` | Không bao giờ hiện. |
| `hover` | `boolean` | `false` | Cũng hiện khi con trỏ rê lên mục kích hoạt (cần extension `desktop` của adapter). Hiện theo focus vẫn hoạt động. |
| `open`, `defaultOpen`, `onOpenChange` | | | Cho ứng dụng hiện nó, chẳng hạn một gợi ý trong lần đầu ghé thăm. |
| `onPlacement` | `(placement) => void` | | Nó đã đặt ở đâu: `{ x, y, side, arrow }`. |
| `animated` | `boolean` | `true` | Mờ dần vào và ra theo chuyển động của theme. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| ẩn | Không vẽ gì. |
| hiện | Nền `colors.foreground`, chữ `colors.background` cỡ `sm`, `radius.sm`, đệm ngang `spacing.sm` và dọc `spacing.xs`; ô phím tắt màu `colors.mutedForeground`. Mờ dần vào trong `motion.duration`. |

## Focus và phím remote

Tooltip không có phím riêng và không bao giờ nhận focus; các phím mũi tên và **OK** tới nút như bình thường.

| Phím | Hành động |
| --- | --- |
| Focus đi vào nút | Hiện nó sau `delay` (ngay lập tức nếu trong vòng `skipDelay` của tooltip khác). |
| Focus rời đi | Ẩn nó sau `closeDelay`. |
| **OK** / **Enter** / click lên nút có hành động, hoặc khi một overlay mở ra | Hủy thời gian chờ và ẩn ngay lập tức. |
| **Back** / **Escape** | Ẩn tooltip đang hiện, và không đi xa hơn; khi không có tooltip nào hiện, Back tới ứng dụng. |

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột lên một nút chỉ đánh dấu nó: focus, và do đó tooltip, vẫn ở chỗ cũ. Một cú click chuyển focus tới nút, nên tooltip của nó hiện sau thời gian chờ. Bản thân tooltip không nhận con trỏ: một cú click lên nó tới thứ nằm bên dưới.

## Cảm ứng

Một cú chạm chuyển focus và nhấn nút, và tooltip của nó hiện sau thời gian chờ. Màn hình cảm ứng không có rê chuột, nên đừng giấu thứ gì chỉ trong tooltip mà người dùng cảm ứng cần thấy trước.

## Trợ năng

Khi nó hiện, văn bản (hoặc `announcement`) được đọc sau nhãn của chính nút, như một mô tả: `"Pause, button"`, rồi `"Pause"`. Hãy đặt `label` cho cả các nút biểu tượng: trình đọc màn hình đọc nhãn ngay lập tức, còn tooltip chỉ sau thời gian chờ.

## Adapter

Nó cần `Overlay`, `FocusScope` và `bounds` từ adapter: các module `overlay` và `focusScope` của `@tv-ui/adapter-solidtv`; con trỏ không cần gì thêm: nó đi theo focus.

## Theme token

`colors.foreground`, `background`, `mutedForeground`; `typography.fontFamily`, `sm`; `spacing.xs`, `sm`; `radius.sm`; `motion.duration`, `easing`.
