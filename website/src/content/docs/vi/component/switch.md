---
title: Switch
description: Công tắc bật/tắt có style.
group: Component
order: 22
---

`Switch` là một control bật/tắt có nhãn dành cho các màn hình cài đặt: nhãn, rồi đến một rãnh hình viên thuốc có núm trượt sang phải khi công tắc bật. Nó được xây dựng trên [`createToggle`](/base/toggle) và [Button](/base/button) của base.

## Import

```tsx
import { Switch } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/switch/usage"></tv-preview>

```tsx
<Switch
  label="Autoplay next episode"
  defaultPressed
  onPressedChange={(on) => settings.setAutoplay(on)}
/>;
```

Dạng controlled:

<tv-preview name="component/switch/controlled"></tv-preview>

```tsx
const [subtitles, setSubtitles] = createSignal(false);

<Switch
  label="Subtitles"
  pressed={subtitles()}
  onPressedChange={setSubtitles}
/>;
```

Một cột cài đặt:

<tv-preview name="component/switch/settings"></tv-preview>

```tsx
<List orientation="vertical" autofocus>
  <Switch label="Autoplay" defaultPressed />
  <Switch label="Subtitles" />
  <Switch label="Audio description" disabled />
</List>;
```

`description` là một dòng chữ nhạt dưới nhãn; ở switch có `width` nó xuống dòng tối đa hai dòng bên cạnh rãnh:

<tv-preview name="component/switch/descriptions"></tv-preview>

```tsx
<List orientation="vertical" autofocus>
  <Switch
    label="Audio description"
    description="A voice tells what happens"
    width={560}
    justify="space-between"
  />
  <Switch
    label="Data saver"
    description="Smaller pictures"
    width={560}
    justify="space-between"
  />
</List>;
```

## Props

Nhận mọi prop của [Button của base](/base/button) trừ `children`, `onPress` và `label`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `label` | `string` | bắt buộc | Chữ bên cạnh rãnh, cũng được đọc lên cùng với trạng thái. Có `width` thì nó chiếm chỗ rãnh chừa lại, nên rãnh nằm ở cuối hàng, và xuống tối đa hai dòng rồi bị cắt. |
| `description` | `string` | | Một dòng chữ nhạt dưới nhãn, cũng được đọc lên. Có `width` thì xuống tối đa hai dòng trong chỗ rãnh chừa lại, rồi bị cắt. |
| `icon` | `(size: number) => Element` | | Vẽ một biểu tượng hoặc ảnh nhỏ trước nhãn, cao và rộng bằng `size` (`md.lineHeight`). Không được đọc lên. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách báo focus: `"fill"` đổi nền hàng thành `colors.focus` với nhãn màu `colors.focusForeground`; `"ring"` vẽ vòng `focus.ringWidth` màu `colors.ring` bên ngoài nó, sát mép (cách `focus.ringOffset` khi theme đặt). |
| `pressed` | `boolean` | | Trạng thái controlled: bật khi là true. |
| `defaultPressed` | `boolean` | `false` | Trạng thái ban đầu khi uncontrolled. |
| `onPressedChange` | `(pressed: boolean) => void` | | Được gọi với trạng thái tiếp theo mỗi lần bấm. |
| `disabled` | `boolean` | `false` | Độ mờ đục 40%, bỏ qua Enter, hover và click, bị bỏ qua khi điều hướng. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| tắt | Rãnh màu `colors.muted`, núm màu `colors.mutedForeground` ở bên trái. |
| bật (`$pressed`) | Rãnh màu `colors.primary`, núm màu `colors.primaryForeground` ở bên phải. Núm trượt và màu rãnh chuyển dần trong `motion.duration`. |
| `$focus` | Cả hàng có nền `colors.focus`, nhãn màu `colors.focusForeground`; với `focusStyle="ring"`, nền `colors.surface` và vòng `focus.ringWidth` màu `colors.ring` bên ngoài hàng. |
| `$disabled` | Độ mờ đục 40%. |

## Focus và phím remote

- **Enter** đảo công tắc và gọi `onPressedChange`.
- Dùng một [List](/components/list) dọc để di chuyển giữa các công tắc bằng Up và Down.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** chỉ đổi sắc nhẹ phần rãnh công tắc (giữ nền của hàng nhãn trong suốt); focus vẫn ở chỗ cũ.
- **Click** đảo công tắc và gọi `onPressedChange`, cùng con đường với Enter.
- **Bị vô hiệu hóa:** công tắc bị vô hiệu hóa bỏ qua hover và click.
- **Tắt con trỏ:** con trỏ tắt cho tới khi ứng dụng gọi [`usePointer`](/base/pointer); `usePointer({ enabled: false })` hoặc một accessor `enabled` sẽ tắt nó trên toàn ứng dụng. Không có công tắc riêng cho từng component: chỉ component bị vô hiệu hóa mới nằm ngoài tầm với của con trỏ.

## Trợ năng

Khi nhận focus, trình đọc màn hình đọc nhãn và trạng thái, ví dụ `"Autoplay, on"` hoặc `"Autoplay, off"`. Có `description` thì đọc nó sau cùng: `"Audio description, off, A voice tells what happens"`.

## Adapter

Chạy được trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) và theme token. Với `@tv-ui/adapter-solidtv`, góc bo tròn và viền được vẽ qua các shader mặc định của @solidtv/solid, do ứng dụng đăng ký khi khởi động (`registerDefaultShaders`).

## Theme token

`colors.foreground`, `primary`, `primaryForeground`, `muted`, `mutedForeground`, `surface`, `ring`; `typography.fontFamily`, `sm` (mô tả), `md` (chiều cao rãnh là `md.lineHeight`, chiều rộng gấp đôi); `spacing.xs`, `sm`, `md`; `radius.md`, `full`; `focus.ringWidth`; `motion.duration`, `motion.easing`.
