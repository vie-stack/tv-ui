---
title: Color Picker
description: Bộ chọn màu HSV/HSL chưa có kiểu dáng gồm vùng độ bão hoà - độ sáng 2D, thanh sắc độ, độ mờ, ô nhập mã hex và bảng mẫu màu.
group: Base
order: 51
---

`ColorPicker` chọn màu `#rrggbbaa` 8 chữ số bằng vùng chọn bão hoà - độ sáng 2D, thanh sắc độ, thanh độ mờ tuỳ chọn, ô nhập hex kèm ô xem trước và dãy mẫu màu có sẵn. Hỗ trợ kéo bằng con trỏ (`crosshair` và `ew-resize`) cùng điều khiển đầy đủ bằng bàn phím / remote.

## Import

```tsx
import { ColorPicker } from "@tv-ui/base";
// hoặc subpath opt-in:
import { ColorPicker } from "@tv-ui/base/color-picker";
```

## Cách dùng

<tv-preview name="base/color-picker/usage"></tv-preview>

```tsx
const [color, setColor] = createSignal<Color>("#3b82f6ff");
<ColorPicker
  width={340}
  areaHeight={160}
  value={color()}
  onValueChange={setColor}
  swatches={["#ef4444ff", "#f59e0bff", "#22c55eff", "#3b82f6ff", "#a855f7ff"]}
  autofocus
/>;
```

## Props

Mọi prop của [Box](/base/host#box) ngoại trừ `children`, `direction` và `alpha`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `value` | `Color` | — | Màu `#rrggbbaa` 8 chữ số được kiểm soát. |
| `defaultValue` | `Color` | `"#3b82f6ff"` | Màu ban đầu khi không kiểm soát. |
| `onValueChange` | `(color: Color) => void` | — | Gọi mỗi khi màu thay đổi. |
| `alpha` | `boolean` | `true` | Hiện thanh độ mờ và mã hex 8 chữ số. |
| `showInput` | `boolean` | `true` | Hiện ô nhập hex và ô xem trước. |
| `swatches` | `readonly Color[]` | — | Danh sách màu chọn nhanh bên dưới. |
| `width` | `number` | `320` | Chiều rộng tổng của bộ chọn (pixel sân khấu). |
| `areaHeight` | `number` | `180` | Chiều cao vùng bão hoà - độ sáng 2D. |
| `barHeight` | `number` | `20` | Chiều cao thanh sắc độ và độ mờ. |
| `swatchSize` | `number` | `28` | Kích thước mỗi ô mẫu màu. |
| `gap` | `number` | `12` | Khoảng cách giữa các thành phần. |
| `columns` | `number` | `12` | Số cột màu trong lưới 2D. |
| `rows` | `number` | `8` | Số hàng màu trong lưới 2D. |
| `hueSteps` | `number` | `24` | Số bước sắc độ trên thanh hue. |
| `disabled` | `boolean` | `false` | Tắt mọi tương tác. |
| `label` | `string` | `"Color"` | Tiền tố nhãn cho trình đọc màn hình. |
| `look` | `ColorPickerLook` | — | Bảng kiểu, màu con trỏ, màu ca-rô, prop cho ô nhập hex và `preview` (`radius` của ô xem trước, mặc định 4, và một `border` vẽ đè lên màu của nó, để màu trùng với bảng vẫn hiện rõ cạnh; mặc định không có). |
| `autofocus` | `boolean` | `false` | Focus vào vùng 2D khi gắn. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Các khoá cơ sở trong `look.areaStyle`, `look.barStyle`, `look.swatchStyle`. |
| `$focus` | Kiểu focus cho thành phần đang được chọn (vùng 2D, thanh hue, thanh alpha, ô nhập hoặc mẫu màu). |
| `$disabled` | Khi `disabled` là true. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Di chuyển giữa vùng 2D, thanh hue, thanh alpha, ô hex và mẫu màu (hoặc chỉnh độ sáng khi bật chế độ sửa 2D bằng **OK**, hoặc giữ **Shift**). |
| **Left** / **Right** | Chỉnh độ bão hoà, sắc độ hoặc độ mờ (`Shift` cho bước nhỏ), hoặc duyệt mẫu màu. |
| **OK** / Enter | Bật/tắt chỉnh độ sáng 2D, mở nhập hex, hoặc chọn mẫu màu. |
| **Home** / **End** | Đưa sắc độ hoặc độ mờ về cực tiểu hoặc cực đại. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), kéo vùng 2D giữ con trỏ `crosshair`, kéo thanh sắc độ hoặc độ mờ giữ `ew-resize`, và click vào mẫu màu sẽ chọn ngay lập tức.

## Khả năng tiếp cận

Mỗi điều khiển con đọc rõ vai trò và giá trị hiện tại (ví dụ `"Color saturation and brightness, #3B82F6FF"`, `"Color hue, 217 degrees"`, `"Color opacity, 100%"`).

## Adapter

Hoạt động trên mọi adapter. Mọi dải màu được vẽ bằng các hộp cơ bản nên không cần shader riêng.

## Token của theme

Không có. [Color Picker](/components/color-picker) có kiểu dáng đọc từ theme.
