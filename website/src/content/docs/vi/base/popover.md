---
title: Popover
description: Một bảng không style cạnh node đã mở nó (hoặc tại một điểm), được đặt và lật để luôn ở trong stage.
group: Base
order: 19
---

`Popover` là một bảng không style phía trên ứng dụng, cạnh thứ đã mở nó: dưới một nút, bên cạnh một poster, tại điểm của một cú click chuột phải. Nó tự đặt mình ở phía bạn yêu cầu, lật sang phía bên kia khi không đủ chỗ, và được giữ trong một ranh giới (stage). Nó không có lớp phủ: ứng dụng vẫn hiện rõ. Như một dialog, nó nhận focus khi mở, giữ các phím mũi tên bên trong, đóng bằng Back hoặc một lần nhấn bên ngoài và trả focus lại.

Việc đặt vị trí là `placeAnchored({ anchor, size, side, align, offset, boundary, margin, flip })` trong `@tv-ui/core/overlay`, một hàm thuần.

## Import

```tsx
import { Popover, useOverlay, type PopoverProps } from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/popover/usage"></tv-preview>

```tsx
const [quality, setQuality] = createSignal("Auto");

<Popover
  width={360}
  color="#171717ff"
  radius={16}
  padding={24}
  gap={12}
  trigger={(popover) => (
    <Button label="Quality" onPress={popover.toggle}>
      <Text>Quality</Text>
    </Button>
  )}
>
  {["Auto", "1080p", "720p"].map((q) => (
    <Item onPick={setQuality}>{q}</Item>
  ))}
</Popover>;
```

`open()` neo nó vào node đang có focus: trigger vừa được nhấn. `anchor` chỉ định một node khác.

### Các phía

<tv-preview name="base/popover/sides"></tv-preview>

```tsx
<List gap={24}>
  {(["top", "bottom", "left", "right"] as const).map((side) => (
    <Popover
      side={side}
      width={280}
      trigger={(popover) => (
        <Button label={side} onPress={popover.toggle}>
          <Text>{side}</Text>
        </Button>
      )}
    >
      <Text>{`side="${side}"`}</Text>
    </Popover>
  ))}
</List>;
```

### Tại một điểm

`openAt(x, y)` mở nó tại một điểm trên stage, cho một cú click chuột phải; `point` làm điều tương tự dưới dạng prop:

<tv-preview name="base/popover/atPoint"></tv-preview>

```tsx
<Popover
  width={360}
  trigger={(popover) => (
    <Focusable
      label="Poster"
      onPress={() => popover.open()}
      onContextMenu={(e) => (popover.openAt(e.x, e.y), true)}
    >
      <Text>Poster</Text>
    </Focusable>
  )}
>
  <Item onPick={setPicked}>Play</Item>
  <Item onPick={setPicked}>Add to my list</Item>
</Popover>;
```

## Props

Các prop [Box](/base/host#box) của bảng, các prop trạng thái mở và đóng của [Dialog](/base/dialog#props) (`open`, `defaultOpen`, `onOpenChange`, `closeOnBack`, `closeOnPressOutside`, `onBeforeClose`, `onClose`, `trap`, `autofocus`, `restoreFocus`, `layer`, `announce`, `motion`), cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `trigger` | `(control: PopoverTriggerControl) => Element` | | Vẽ tại chỗ; `control` có `open()`, `close()`, `toggle()`, `openAt(x, y)`, `opened()`. |
| `anchor` | `HostNode` | node đang có focus | Thứ mà nó mở ra bên cạnh. |
| `point` | `{ x, y }` | | Một điểm để mở tại đó, thay cho anchor. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Phía của anchor mà nó mở ra. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Cách nó căn dọc theo phía đó. |
| `offset` | `number` | `12` | Khoảng cách tới anchor. |
| `flip` | `boolean` | `true` | Sang phía bên kia khi phía này không đủ chỗ và phía kia nhiều chỗ hơn. |
| `boundary` | `Rect` | stage | Hình chữ nhật mà nó ở trong. |
| `margin` | `number` | `24` | Khoảng trống giữ với các cạnh của ranh giới. |
| `width` | `number` | `480` | Chiều rộng. |
| `height` | `number` | của nội dung | Chiều cao. |
| `onPlacement` | `(placement: { x, y, side, arrow }) => void` | | Nó đã đặt ở đâu: phía sau khi lật, và `arrow`, tâm của anchor dọc theo cạnh của nó. |

## Trạng thái

`opened()` trên control của trigger. Khi có `motion`, nó mờ dần vào và ra.

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Phím mũi tên** | Di chuyển bên trong nó; không bao giờ ra ngoài (`trap`, mặc định `true`). |
| **Back** / **Escape** | Đóng nó với `"back"`, và focus quay về trigger. |

## Chuột và con trỏ

Rê chuột và lần nhấn tới nội dung của nó. Một lần nhấn ở bất kỳ đâu bên ngoài đóng nó (`"outside"`), và một lần nhấn lên trigger ngay sau đó không mở lại nó, nên click vào trigger sẽ bật tắt nó. Ứng dụng xung quanh không bị che, nhưng không nhận lần nhấn nào khi nó đang mở. Nó đi theo anchor khi anchor di chuyển, và với `trap`, không gì phía sau cuộn khi nó đang mở.

## Cảm ứng

Chạm bên trong tới nội dung của nó, chạm bên ngoài đóng nó.

## Trợ năng

Focus đi vào khi nó mở và quay lại khi nó đóng. `announce` được đọc lên khi nó mở.

## Adapter

`Overlay`, `FocusScope`, `bounds(node)` (vị trí của anchor) và `viewport()`. `rightClick` trong `@tv-ui/adapter-solidtv` báo các cú click chuột phải tới `onContextMenu`, cho `openAt`.

## Theme token

Không có.
