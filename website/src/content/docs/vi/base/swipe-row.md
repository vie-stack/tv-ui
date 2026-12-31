---
title: Swipe Row
description: Một hàng chưa có kiểu dáng, kéo sang bên để hiện một thao tác phía sau cuối hàng.
group: Base
order: 56
---

`SwipeRow` là một `Focusable` nằm trong một box đúng kích thước của nó, với một thao tác phía sau cuối hàng. Ngón tay hoặc chuột kéo hàng về phía đầu hàng và thao tác hiện ra; quá một phần ba chiều rộng của thao tác, hoặc khi vuốt nhanh, hàng ở lại trạng thái mở, nếu không thì bật về. Mỗi lúc chỉ một hàng mở. Nó không có màu riêng. Để có bản theo theme, dùng [Swipe Row](/components/swipe-row) đã có kiểu.

## Import

```tsx
import { SwipeRow } from "@tv-ui/base/swipe-row";
```

Đây là subpath tự chọn: ứng dụng không import nó thì không mang theo chút nào.

## Cách dùng

<tv-preview name="base/swipe-row/usage"></tv-preview>

```tsx
<List orientation="vertical" gap={12} autofocus>
  <For each={items()} keyed={(item) => item.id}>
    {(item) => (
      <SwipeRow
        width={880}
        height={80}
        label={item().title}
        onPress={() => open(item())}
        style={rowStyle}
        actionLabel="Delete"
        actionWidth={180}
        actionStyle={{ color: "#b91c1cff", radius: 12 }}
        action={<Text color="#ffffffff">Delete</Text>}
        onAction={() => remove(item().id)}
      >
        <Text>{item().title}</Text>
      </SwipeRow>
    )}
  </For>
</List>;
```

Box của thao tác nằm dưới cả hàng và chỉ có mặt khi hàng lệch sang bên, nên hãy cho hàng một màu nền đặc. Thứ hiện trên thao tác được căn giữa trong `actionWidth`.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | Kích thước của hàng. Bắt buộc cả hai; thao tác cao bằng hàng. |
| `onPress` | `() => void` | | Được gọi khi nhấn OK, bấm chuột hoặc chạm vào hàng; không bao giờ do vuốt, hay do lần chạm đóng hàng. |
| `actionLabel` | `string` | | Tên của thao tác, được đọc khi nó nhận focus. Bắt buộc. |
| `actionWidth` | `number` | | Hàng trượt bao xa. Bắt buộc. |
| `onAction` | `() => void` | | Việc mà thao tác làm. Hàng đóng lại trước. |
| `action` | `Element \| ((focused) => Element)` | | Thứ hiện trên thao tác. Hàm nhận biết nó có focus hay không. |
| `actionStyle` | `BoxStyleSheet` | | Kiểu dáng của thao tác, với `$focus` cho remote. |
| `keys` | `boolean` | `true` | Phím Phải hiện thao tác và đưa focus vào nó, phím Delete thực hiện luôn. |
| `motion` | `Motion` | 200 ms, `"ease-out"` | Cách hàng trượt mở, đóng hoặc bật về. |
| `onOpenChange` | `(open) => void` | | Được gọi với `true` khi hàng mở và `false` khi đóng. |

Mọi prop khác của [Focusable](/base/host) được chuyển cho hàng.

## Trạng thái

| Trạng thái | Điều xảy ra |
| --- | --- |
| đóng | Chỉ có hàng được tạo. |
| đang kéo | Hàng theo con trỏ; quá chiều rộng của thao tác thì theo ít dần. |
| mở | Hàng dừng lệch sang bên `actionWidth`. |
| bị tắt | Không nhấn, vuốt hay dùng phím được. |
| giảm chuyển động | Hàng mở hoặc đóng ngay lập tức. |

## Focus và phím remote

Phím Phải trên hàng mở nó và đưa focus vào thao tác; OK ở đó gọi `onAction`; Trái và Back đóng hàng, focus trở về hàng. Phím Delete trên hàng gọi `onAction` ngay. Khi focus rời một hàng đang mở, hàng đó đóng lại. `keys={false}` tắt phím Phải và Delete.

## Chuột và con trỏ

Khi [usePointer](/base/pointer) đang chạy, chuột kéo được hàng khi vượt quá 10 pixel. Nhấn chỗ khác, cuộn danh sách quanh nó, hoặc nhấn vào hàng đang mở sẽ đóng nó; lần nhấn đó không nhấn hàng nào.

## Cảm ứng

Cú vuốt của ngón tay bắt đầu khi vượt quá 10 pixel CSS và đi chủ yếu theo chiều ngang; cú vuốt lên hay xuống thuộc về danh sách cho đến hết. Khi lần chạm bị huỷ (trình duyệt lấy mất ngón tay), hàng trở về như trước đó.

## Trợ năng

- `label` và `actionLabel` được đọc khi hàng và thao tác nhận focus.
- Các phím làm được việc của cú vuốt; với `keys={false}`, hãy đặt một nút cho thao tác ở chỗ khác.

## Adapter

Nó hoạt động như nhau trên cả hai adapter và không cần extension riêng. Việc đóng khi cuộn dùng các extension `scroll`, `reveal` và `focusScope`; thêm `dragScroll` và `touch` ở nơi ngón tay cuộn danh sách.
