---
title: Color Picker
description: Bảng chọn màu HSV/HSL theo theme với vùng chọn 2D, thanh sắc độ, độ mờ, ô nhập hex và bảng mẫu màu.
group: Component
order: 71
---

`ColorPicker` vẽ bảng chọn màu theo theme gồm vùng bão hoà - độ sáng 2D, thanh sắc độ và thanh độ mờ tuỳ chọn, ô nhập mã hex kèm ô xem trước và dãy mẫu màu. Các điều khiển khi focus hiện vòng ngoài của theme và không phóng to. Xây dựng trên [Color Picker](/base/color-picker) của base.

## Import

```tsx
import { ColorPicker } from "@tv-ui/component";
// hoặc subpath opt-in:
import { ColorPicker } from "@tv-ui/component/color-picker";
```

## Cách dùng

<tv-preview name="component/color-picker/usage"></tv-preview>

```tsx
const [color, setColor] = createSignal<Color>("#3b82f6ff");
<ColorPicker
  value={color()}
  onValueChange={setColor}
  swatches={["#ef4444ff", "#f59e0bff", "#22c55eff", "#3b82f6ff", "#a855f7ff"]}
  autofocus
/>;
```

### Gọn không có độ mờ

Đặt `size="sm"` và `alpha={false}` cho bảng thuộc tính gọn khi chỉ chỉnh màu RGB không trong suốt:

<tv-preview name="component/color-picker/compact"></tv-preview>

```tsx
const [color, setColor] = createSignal<Color>("#22c55eff");
<ColorPicker
  size="sm"
  alpha={false}
  value={color()}
  onValueChange={setColor}
  autofocus
/>;
```

## Props

Mọi prop của [base Color Picker](/base/color-picker) ngoại trừ `look`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md"` | `"md"` | Mật độ kích thước lấy từ khoảng cách và cỡ chữ của theme. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Nền bảng `colors.surface` với viền khung của theme, `frameBorder(theme)` (`borderWidth`, không có thì 2, màu `colors.border`), giống ô nhập hex, ô xem trước và mọi mẫu màu: một mẫu màu (hoặc màu đã chọn) trùng màu bảng vẫn hiện rõ cạnh. Vùng 2D và các thanh dùng `noRing(theme)`. Khi rê chuột, viền của mẫu màu chuyển sang `colors.mutedForeground`. |
| `$focus` | Vòng ngoài `focusRing(theme)` trên vùng 2D, thanh trượt, ô nhập hoặc mẫu màu đang focus, `scale: focus.scale` (1). |
| `$disabled` | Điều khiển bị tắt sẽ mờ đi và bỏ qua focus / con trỏ. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Di chuyển giữa vùng 2D, thanh hue, thanh alpha, ô hex và mẫu màu (hoặc chỉnh độ sáng trong chế độ sửa 2D). |
| **Left** / **Right** | Chỉnh độ bão hoà, sắc độ, độ mờ (`Shift` cho bước nhỏ) hoặc duyệt mẫu màu. |
| **OK** / Enter | Bật/tắt chỉnh độ sáng 2D, nhập mã hex hoặc chọn mẫu màu. |
| **Home** / **End** | Đưa sắc độ hoặc độ mờ về hai đầu. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), kéo vùng 2D giữ `crosshair`, kéo thanh sắc độ hoặc độ mờ giữ `ew-resize`, và click vào mẫu màu để chọn ngay.

## Khả năng tiếp cận

Đọc rõ từng điều khiển con cùng mã hex, góc sắc độ hoặc phần trăm độ mờ.

## Adapter

Hoạt động trên mọi adapter.

## Token của theme

`colors.surface`, `colors.background`, `colors.muted`, `colors.secondary`, `colors.border`, `colors.foreground`, `colors.mutedForeground`, `colors.ring`, `borderWidth`, `radius.sm`, `radius.md`, `spacing.xs`, `spacing.sm`, `typography.sm`, `typography.md`, `focus.scale`, `focus.ringWidth`, `focus.ringOffset`.
