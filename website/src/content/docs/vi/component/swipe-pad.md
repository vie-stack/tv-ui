---
title: Swipe Pad
description: "Vùng vuốt trên điện thoại: vuốt để chuyển focus trên màn hình khác, chạm là OK."
group: Component
order: 78
---

`SwipePad` là một mặt phẳng cho ứng dụng điện thoại điều khiển màn hình khác: vuốt trên nó là chuyển focus của màn hình kia, vuốt dài hơn thì đi nhiều bước hơn, và chạm là OK. Mũi tên mờ ở mỗi cạnh sáng lên theo hướng vừa đi, và một chấm mờ đi theo ngón tay. Nó được xây dựng trên [Swipe Pad](/base/swipe-pad) của base.

## Import

```tsx
import { SwipePad } from "@tv-ui/component/swipe-pad";
```

Đây là subpath tự chọn: ứng dụng không import nó thì không mang theo chút nào.

## Cách dùng

Vuốt trên vùng này bằng ngón tay, hoặc kéo bằng chuột. Ô vuông bên phải đi theo các bước.

<tv-preview name="component/swipe-pad/usage"></tv-preview>

```tsx
<SwipePad
  width={900}
  height={560}
  label="Touch pad"
  onStep={(direction) => sendKey(direction)}
  onPress={() => sendKey("ok")}
>
  <Text>Swipe to move, tap to choose</Text>
</SwipePad>;
```

## Các bước

- Bước đầu đến sau 24 pixel CSS, nên một cú vuốt ngắn là một bước; mỗi `step` pixel tiếp theo là thêm một bước.
- Ngón tay dừng ở cuối cú vuốt sẽ lặp lại bước đó sau 450 ms, lúc đầu chậm, rồi nhanh dần đến 11 lần mỗi giây. Nhấc tay là dừng ngay.
- Cú vuốt giữ hướng của nó dù ngón cái lệch đi. Rẽ hẳn sang hướng khác thì theo hướng mới mà không cần nhấc tay, và quay lại thì tính một `step` từ điểm xa nhất.
- Nếu nơi nhận bước chậm hơn ngón tay, hãy chỉ giữ vài bước chờ và bỏ chúng khi `onPoint` trả `null`.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | Kích thước của vùng vuốt. Bắt buộc cả hai. |
| `onStep` | `(direction, repeat) => void` | | Được gọi cho mỗi bước, `"up"`, `"down"`, `"left"` hoặc `"right"`, và gọi lại (`repeat`) khi ngón tay dừng ở cuối cú vuốt. Bắt buộc. |
| `onPress` | `() => void` | | Được gọi khi chạm, bấm chuột, hoặc nhấn OK lúc vùng vuốt có focus. |
| `onLongPress` | `() => boolean \| void` | | Được gọi khi ngón tay giữ yên nửa giây; lúc nhấc lên không nhấn gì nữa. Trả về `false` để vẫn tính là chạm. |
| `step` | `number` | `64` | Ngón tay đi bao xa, tính bằng pixel CSS, cho mỗi bước sau bước đầu. Càng ngắn càng nhạy. |
| `onPoint` | `(point \| null) => void` | | Vị trí ngón tay, theo pixel của stage trong vùng vuốt; `null` khi nhấc lên. |
| `children` | `Element` | | Hiện ở giữa vùng vuốt: một câu chỉ cách dùng. |

Mọi prop khác của [Focusable](/base/host) đều chuyển cho vùng vuốt.

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| chờ | Mặt màu `secondary`, mũi tên mờ. |
| đang vuốt | Chấm đi theo ngón tay, mũi tên của bước vừa rồi sáng lên. |
| bị tắt | Không có bước nào, không nhấn được. Còn 40%. |

## Focus và phím remote

Các phím mũi tên đi qua vùng vuốt như mọi điều khiển khác, và OK trên nó gọi `onPress`. Vuốt là việc của ngón tay, nên đừng hiện nó ở nơi không có màn cảm ứng (TV).

## Chuột và con trỏ

Khi [usePointer](/base/pointer) đang chạy, kéo chuột trên vùng này cho các bước như ngón tay, và bấm chuột là nhấn.

## Cảm ứng

Khoảng cách tính bằng pixel CSS, nên một bước dài như nhau trên mọi điện thoại. Khi cú chạm bị huỷ (trình duyệt hoặc ngón thứ hai lấy mất), nó kết thúc mà không nhấn gì. Trong ứng dụng Android, hãy giữ cử chỉ quay lại của hệ thống khỏi mép vùng vuốt bằng `systemGestureExclusionRects`.

## Trợ năng

Hãy cho `label`. Vuốt không được là cách duy nhất: giữ các nút mũi tên để người dùng đổi sang, vì trình đọc màn hình dùng cú vuốt cho việc của nó.

## Adapter

Nó hoạt động như nhau trên cả hai adapter và không cần extension riêng; thêm `touch` cho ngón tay, và `image` cho các mũi tên.

## Theme token

`colors.secondary`, `secondaryForeground`, `ring`; `radius.lg`; `spacing.sm`, `md`, `xl`; `typography.lg`; `motion.duration`, `motion.easing`.
