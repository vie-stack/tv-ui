---
title: Tooltip
description: Một nhãn không style hiện cạnh node đang có focus sau một lúc chờ, không bao giờ nhận focus hay con trỏ.
group: Base
order: 20
---

`Tooltip` bọc một hoặc nhiều node nhận focus và hiện `content` của nó cạnh node đang có focus sau một lúc chờ ngắn, khi focus vẫn ở bên trong. Nó được vẽ trên một lớp inert: nó không bao giờ nhận focus hay lần nhấn, nên remote và con trỏ hoạt động như thể nó không có ở đó. Đi từ một tooltip sang tooltip tiếp theo sẽ hiện tooltip đó ngay.

Quy tắc thời gian là `tooltipDelay(now, lastClosedAt, delay, skip)` trong `@tv-ui/core/overlay`, với `TOOLTIP_DELAY` (500), `TOOLTIP_CLOSE_DELAY` (150) và `TOOLTIP_SKIP_DELAY` (300).

## Import

```tsx
import { Tooltip, type TooltipProps } from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/tooltip/usage"></tv-preview>

```tsx
<List gap={24}>
  {["Play", "Restart", "Subtitles"].map((name) => (
    <Tooltip
      content={<Text color="#0a0a0aff">{name}</Text>}
      announcement={name}
      width={200}
      height={48}
      bubble={{ color: "#fafafaff", radius: 8, padding: [8, 16] }}
    >
      <Button label={name}>
        <Text>{name[0]}</Text>
      </Button>
    </Tooltip>
  ))}
</List>;
```

Phần bọc là một [FocusScope](/base/host#overlay) dạng hàng quanh các con của nó: cho nó các prop Box để bố trí chúng.

## Props

Các prop Box của phần bọc, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `content` | `Element \| string` | | Bắt buộc: thứ nó hiện. |
| `children` | `Element` | | Thứ mà nó dành cho. |
| `bubble` | `BoxProps` | | Giao diện của box quanh nội dung. |
| `width` | `number` | `320` | Chiều rộng của box. |
| `height` | `number` | của nội dung | Chiều cao của box. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | Phía của node đang có focus mà nó hiện ra. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | Cách nó căn. |
| `offset` | `number` | `12` | Khoảng cách tới node. |
| `margin` | `number` | `24` | Khoảng trống giữ với các cạnh stage. |
| `delay` | `number` | `500` | Số mili giây có focus trước khi nó hiện. |
| `closeDelay` | `number` | `150` | Số mili giây trước khi nó ẩn sau khi focus đã rời đi. |
| `skipDelay` | `number` | `300` | Sau khi một tooltip ẩn, tooltip tiếp theo hiện ngay trong khoảng này. |
| `announcement` | `string \| false` | `content` khi là chuỗi | Được đọc lên khi nó hiện. |
| `disabled` | `boolean` | `false` | Không bao giờ hiện. |
| `open`, `defaultOpen`, `onOpenChange` | | | Cho ứng dụng hiện nó. |
| `motion` | `Motion` | không có | Hiệu ứng mờ dần. |
| `onPlacement` | `(placement) => void` | | Nó đã đặt ở đâu: `{ x, y, side, arrow }`. |

## Trạng thái

Hiện hoặc ẩn; khi có `motion`, độ mờ của box thay đổi dần.

## Focus và phím remote

Nó không nhận focus. Focus đi vào các con của nó bắt đầu thời gian chờ; rời đi bắt đầu thời gian chờ đóng. Kích hoạt một nút bấm có hành động (`onPress`) hoặc mở một lớp overlay (`Dialog`, `Sheet`, `Popover`, `Menu`) sẽ hủy bộ đếm chờ hiện và ẩn tooltip ngay lập tức. **Back** hoặc **Escape** ẩn một tooltip đang hiện và bị tiêu thụ; khi không có tooltip nào hiện, Back đi tiếp tới ứng dụng.

## Chuột và con trỏ

Lớp của nó là inert: con trỏ đi xuyên qua nó. Mặc định, rê chuột lên một con không chuyển focus hay làm tooltip hiện; truyền `hover` (cùng extension `desktop` của adapter) để tooltip cũng hiện khi rê chuột mà vẫn giữ cơ chế hiện theo focus. Một cú click hay chạm sẽ chuyển focus tới con và hiện tooltip. Khi đang hiện, nó đi theo trigger (trang cuộn thì nó cuộn cùng), và ẩn khi trigger ra khỏi tầm nhìn.

## Cảm ứng

Một cú chạm chuyển focus tới một con; tooltip hiện sau thời gian chờ.

## Trợ năng

`announcement` (hoặc `content` dạng chuỗi) được đọc lên khi nó hiện, sau những gì đang được đọc: nhãn của chính con trước, tooltip sau. Hãy đặt `label` riêng cho mỗi con; tooltip chỉ bổ sung cho nó.

## Adapter

`Overlay` (với `inert`), `FocusScope` (cho `onFocusWithin` và Back), `bounds(node)` và `activeNode()`. Trong `@tv-ui/adapter-solidtv`, là các module `overlay` và `focusScope`; một lớp inert được loại khỏi phép thử trúng của con trỏ.

## Theme token

Không có.
