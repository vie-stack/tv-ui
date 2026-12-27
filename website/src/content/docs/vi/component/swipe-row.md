---
title: Swipe Row
description: Một hàng trong danh sách mà ngón tay vuốt sang bên để hiện một thao tác phía sau, như Xoá.
group: Component
order: 77
---

`SwipeRow` là một hàng có một thao tác nằm phía sau cuối hàng: ngón tay (hoặc chuột kéo) đẩy hàng sang bên và "Delete" hiện ra, với màu xoá của theme. Quá một phần ba chiều rộng của thao tác, hoặc khi vuốt nhanh, hàng ở lại trạng thái mở; chưa tới thì nó bật về. Mỗi lúc chỉ một hàng mở. Remote và bàn phím đến cùng thao tác đó bằng phím Phải. Nó được xây dựng trên [Swipe Row](/base/swipe-row) của base.

## Import

```tsx
import { SwipeRow } from "@tv-ui/component/swipe-row";
```

Đây là subpath tự chọn: ứng dụng không import nó thì không mang theo chút nào.

## Cách dùng

Vuốt một hàng sang trái rồi nhấn Delete, hoặc nhấn phím Phải rồi OK. Undo đưa hàng vừa xoá trở lại.

<tv-preview name="component/swipe-row/usage"></tv-preview>

```tsx
<List orientation="vertical" gap={12} autofocus>
  <For each={shows()} keyed={(show) => show.id}>
    {(show) => (
      <SwipeRow
        width={900}
        height={96}
        label={show().name}
        onPress={() => open(show())}
        actionLabel="Delete"
        onAction={() => remove(show())}
      >
        <Text>{show().name}</Text>
      </SwipeRow>
    )}
  </For>
</List>;
```

Hãy cho hàng `width` và `height`; thao tác cao bằng hàng. Vuốt nhầm rất dễ xảy ra, nên đừng xoá hẳn ngay: bỏ hàng khỏi danh sách và cho hoàn tác trong vài giây (một [Notification](/components/notification) có nút), hoặc hỏi lại bằng [Alert Dialog](/components/alert-dialog).

### Thao tác khác

`tone` đổi màu của thao tác, `action` đổi thứ nó hiện. Không có `action` thì nó hiện nhãn của mình.

<tv-preview name="component/swipe-row/anotherAction"></tv-preview>

```tsx
<SwipeRow
  width={900}
  height={96}
  label={title}
  actionLabel="Mark as watched"
  tone="primary"
  onAction={markWatched}
>
  <Text>{title}</Text>
</SwipeRow>;
```

## Props

Mọi prop của [Swipe Row base](/base/swipe-row#props) trừ `actionStyle`, cùng các prop riêng:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | Kích thước của hàng. Bắt buộc cả hai. |
| `onPress` | `() => void` | | Được gọi khi nhấn OK, bấm chuột hoặc chạm vào hàng; không bao giờ do vuốt, hay do lần chạm đóng hàng. |
| `actionLabel` | `string` | | Tên của thao tác: chữ hiện trên nó, và lời đọc khi nó nhận focus. Bắt buộc. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách hàng và thao tác của nó báo focus: nền focus, hay vòng focus (quanh hàng; bên trong thao tác, vì chỗ của hàng cắt nó). |
| `onAction` | `() => void` | | Việc mà thao tác làm. Hàng đóng lại trước. |
| `tone` | `Tone` | `"danger"` | Màu của thao tác. |
| `actionWidth` | `number` | chiều rộng nhãn cộng `spacing.lg` ở hai bên | Hàng trượt bao xa. |
| `action` | `Element \| ((focused) => Element)` | nhãn | Thứ hiện trên thao tác. |
| `keys` | `boolean` | `true` | Phím Phải hiện thao tác và đưa focus vào nó, phím Delete thực hiện luôn. |
| `motion` | `Motion` | 200 ms, `"ease-out"` | Cách hàng trượt mở, đóng hoặc bật về. |
| `onOpenChange` | `(open) => void` | | Được gọi khi hàng mở hoặc đóng. |

Hàng là một [Focusable](/base/host): nó nhận `label`, `disabled`, `autofocus`, `style` và các prop bố cục.

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| đóng | Một hàng màu `surface` với góc `md` của theme; thao tác chưa được tạo. |
| đang kéo | Hàng theo ngón tay, thao tác nằm phía sau; quá chiều rộng của thao tác thì theo ít dần. |
| mở | Hàng dừng lệch sang bên đúng bằng chiều rộng của thao tác. |
| có focus | Hàng, hoặc thao tác, mang màu nền focus của theme. |
| bị tắt | Còn 40%; không nhấn, vuốt hay dùng phím được. |
| giảm chuyển động | Hàng mở hoặc đóng ngay lập tức; nó vẫn theo ngón tay. |

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| OK trên hàng | `onPress`. |
| Phải trên hàng | Hiện thao tác, focus nằm trên nó. |
| OK trên thao tác | `onAction`. |
| Trái hoặc Back trên thao tác | Đóng hàng, focus trở về hàng. |
| Delete trên hàng | `onAction`, không cần mở hàng. |
| Lên, Xuống | Sang hàng kế; hàng đang mở đóng lại. |

Nếu phím Phải dẫn đến chỗ khác (một khung bên cạnh danh sách), đặt `keys={false}` và cho thao tác một chỗ khác, như một nút trong trang riêng của hàng.

## Chuột và con trỏ

Khi [usePointer](/base/pointer) đang chạy, kéo sang trái quá 10 pixel sẽ đẩy hàng như ngón tay. Bấm chuột là nhấn hàng. Nhấn chỗ khác, cuộn, hoặc bấm vào hàng đang mở sẽ đóng nó, và lần nhấn đó không nhấn hàng nào.

## Cảm ứng

Cú vuốt bắt đầu khi vượt quá 10 pixel CSS, và chỉ khi đi chủ yếu theo chiều ngang: vuốt lên hay xuống vẫn cuộn danh sách như trước, kể cả khi bắt đầu trên một hàng. Vuốt không bao giờ nhấn hàng, và mở hàng thứ hai thì hàng thứ nhất đóng lại.

## Trợ năng

- Hãy cho `label` và `actionLabel`; cả hai được đọc khi nhận focus.
- Vuốt không bao giờ là cách duy nhất: các phím làm được cùng việc. Với `keys={false}`, hãy đặt một nút cho thao tác ở chỗ khác.
- Hãy thông báo thứ vừa bị xoá và cách hoàn tác.

## Adapter

Nó hoạt động như nhau trên cả hai adapter và không cần extension riêng. Việc đóng khi cuộn dùng các extension `scroll`, `reveal` và `focusScope`, đã được `@tv-ui/app` bật sẵn; thêm `dragScroll` và `touch` ở nơi ngón tay cuộn danh sách.

## Theme token

`colors.surface` (hàng), `destructive` và `destructiveForeground` (thao tác), `focus` và `focusForeground` (phần có focus); `radius.md`; `spacing.lg` (hai bên nhãn của thao tác); `typography.fontFamily`, `md`; `motion.reduced`.
