---
title: Button
description: Nút bấm có style dành cho màn hình TV.
group: Component
order: 21
---

`Button` có style là [Button](/base/button) của base với giao diện hoàn chỉnh: màu theme theo từng variant, chiều cao và padding theo thang cỡ chữ, góc bo tròn, và màu nền focus của theme khi có focus (`colors.focus`, hoặc vòng viền bên ngoài với `focusStyle="ring"`). Chữ trên nút là `children` của nó, cũng là nội dung trình đọc màn hình đọc lên.

## Import

```tsx
import { Button } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/button/usage"></tv-preview>

```tsx
<Button autofocus onPress={() => player.play()}>
  Play
</Button>;
```

## Variant

<tv-preview name="component/button/variants"></tv-preview>

```tsx
<List>
  <Button variant="primary">Play</Button>
  <Button variant="secondary">Add to list</Button>
  <Button variant="ghost">Trailer</Button>
  <Button variant="danger">Remove</Button>
</List>;
```

| Variant | Nền | Chữ |
| --- | --- | --- |
| `primary` (mặc định) | `colors.primary` | `colors.primaryForeground` |
| `secondary` | `colors.secondary` | `colors.secondaryForeground` |
| `ghost` | trong suốt | `colors.foreground` |
| `danger` | `colors.destructive` | `colors.destructiveForeground` |

## Kích thước

<tv-preview name="component/button/sizes"></tv-preview>

```tsx
<Button size="sm">Skip intro</Button>
<Button size="md">Play</Button>
<Button size="lg">Start watching</Button>
```

| Kích thước | Chữ | Chiều cao | Padding ngang |
| --- | --- | --- | --- |
| `sm` | `typography.sm` | `sm.lineHeight + 2 × spacing.xs` (48) | `spacing.sm` (16) |
| `md` (mặc định) | `typography.md` | `md.lineHeight + 2 × spacing.xs` (56) | `spacing.md` (24) |
| `lg` | `typography.lg` | `lg.lineHeight + 2 × spacing.xs` (68) | `spacing.lg` (40) |

Các số trong ngoặc là giá trị với các theme mặc định.

Trên điện thoại cầm dọc (theme từ `narrowTheme`), nút `md` hoặc `lg` cao ít nhất 36 pixel CSS, vừa một đầu ngón tay (`controlHeight` và `NARROW_CONTROL_HEIGHT` trong `@tv-ui/core`), chữ vẫn căn giữa; nút `sm` vẫn gọn, dành cho chip và tag. TV, máy tính và máy tính bảng giữ chiều cao như trên.


## Biểu tượng

`icon` vẽ một biểu tượng hoặc ảnh nhỏ trước chữ; nó nhận kích thước cần vẽ:

<tv-preview name="component/button/icon"></tv-preview>

```tsx
<Button icon={(size) => <Icon icon={search} size={size} />}>Search</Button>;
```

## Props

Nhận mọi prop của [Button của base](/base/button) (`onPress`, `disabled`, `label` và mọi prop của [Box](/base/host#box)), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | bắt buộc | Chữ trên nút. |
| `icon` | `(size: number) => Element` | | Vẽ một biểu tượng hoặc ảnh nhỏ trước chữ, cao bằng `size` (chiều cao dòng của `size`). Không được đọc lên. |
| `variant` | `"primary" \| "secondary" \| "ghost" \| "danger"` | `"primary"` | Bộ màu, xem ở trên. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ, chiều cao và padding, xem ở trên. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách báo focus: `"fill"` đổi nền nút thành `colors.focus` với chữ màu `colors.focusForeground`; `"ring"` vẽ vòng `focus.ringWidth` màu `colors.ring` bên ngoài nó, cách mép `focus.ringOffset`. |
| `label` | `string` | `children` | Nội dung trình đọc màn hình đọc, khi cần khác với chữ trên nút. |
| `onPress` | `() => void` | | Được gọi khi bấm Enter và khi click bằng con trỏ. |
| `disabled` | `boolean` | `false` | Làm mờ nút xuống 40% và loại nó khỏi việc điều hướng; nút bỏ qua Enter, hover và click. |

Props bạn truyền vào sẽ ghi đè style có sẵn, ví dụ `width={320}` để có độ rộng cố định.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| `$focus` | Nền `colors.focus`, chữ `colors.focusForeground`; với `focusStyle="ring"`, vòng `focus.ringWidth` màu `colors.ring` bên ngoài nút, cách mép `focus.ringOffset`. Không phóng to: kích thước giữ nguyên nên không có gì xung quanh dịch chuyển. Theme có `focus.scale` lớn hơn 1 sẽ làm nó to lên ([Theme](/components/theme)). |
| `$disabled` | Độ mờ đục 40%. |

## Focus và phím remote

- **Enter** gọi `onPress`.
- Đặt các nút trong một [List](/components/list) để di chuyển giữa chúng bằng các phím mũi tên.
- Nút bị vô hiệu hóa sẽ bị bỏ qua khi điều hướng và bỏ qua Enter.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** hiện giao diện hover (nền được pha 12% về phía `foreground`, hoặc `background` khi nền gần màu foreground; không bao giờ là vòng) và để focus ở chỗ cũ.
- **Click** chuyển focus tới nút và bấm nó.
- **Click** gọi `onPress`, cùng con đường với Enter.
- **Bị vô hiệu hóa:** nút bị vô hiệu hóa bỏ qua hover và click.
- **Tắt con trỏ:** con trỏ tắt cho tới khi ứng dụng gọi [`usePointer`](/base/pointer); `usePointer({ enabled: false })` hoặc một accessor `enabled` sẽ tắt nó trên toàn ứng dụng. Không có công tắc riêng cho từng component: chỉ component bị vô hiệu hóa mới nằm ngoài tầm với của con trỏ.

## Trợ năng

Khi nhận focus, trình đọc màn hình đọc `label`, hoặc chữ trên nút khi không có `label`:

<tv-preview name="component/button/accessibility"></tv-preview>

```tsx
<Button variant="ghost" label="Back to home">
  Back
</Button>; // announces "Back to home"
```

## Adapter

Chạy được trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) và theme token. Với `@tv-ui/adapter-solidtv`, góc bo tròn và viền được vẽ qua các shader mặc định của @solidtv/solid, do ứng dụng đăng ký khi khởi động (`registerDefaultShaders`).

## Theme token

`colors.primary`, `primaryForeground`, `secondary`, `secondaryForeground`, `foreground`, `destructive`, `destructiveForeground`, `ring`; `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.md`; `focus.scale`, `focus.ringWidth`; `motion.duration`, `motion.easing`.
