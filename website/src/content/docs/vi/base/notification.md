---
title: Notification
description: Một toaster không style gồm kho toast, bộ hẹn giờ, vị trí, xếp chồng và việc đọc lên, vẽ theo cách của bạn.
group: Base
order: 21
---

Một thông báo, hay toast, là một thông điệp ngắn hiện ở một vị trí trên stage và tự biến mất. Base cho bạn trạng thái và hành vi: `createToaster()` tạo một store mà bạn gọi từ bất kỳ đâu, và `Toaster` vẽ các toast của nó thành các chồng phía trên ứng dụng bằng một hàm `render` do bạn viết. Nó lo các bộ hẹn giờ (tạm dừng khi focus hoặc con trỏ ở trên một toast), tối đa `max` toast mỗi vị trí với số còn lại chờ, Back trên một toast có focus, việc trả focus lại, và đọc lên mỗi toast.

Các quy tắc danh sách (thêm, thay thế theo id, cái gì hiện ở đâu, đồng hồ) là các hàm thuần trong `@tv-ui/core/toast`: `upsertToast`, `removeToast`, `visibleToasts`, `toastPlacements`, `startClock`, `pauseClock`, `resumeClock`, `clockLeft`, `toastAnnouncement`.

## Import

```tsx
import {
  Toaster,
  createToaster,
  type Toast,
  type ToastControl,
  type ToastOptions,
  type ToasterStore,
} from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/notification/usage"></tv-preview>

```tsx
const toaster = createToaster({ placement: "top-right" });

<>
  <Button label="Notify" onPress={() => toaster.show({ message: "Saved" })}>
    <Text>Notify</Text>
  </Button>
  <Toaster
    toaster={toaster}
    width={480}
    render={(toast, control) => (
      <Box
        width={480}
        padding={24}
        radius={12}
        color="#262626ff"
        direction="column"
        align="start"
        gap={8}
      >
        <Text>{toast.message ?? ""}</Text>
        <Text>
          {control.left() === null
            ? ""
            : `${Math.ceil(control.left()! / 1000)} s left`}
        </Text>
      </Box>
    )}
  />
</>;
```

`render` nhận toast và một `control`: `dismiss()` (nút đóng của nó), `act()` (chạy hành động của nó, rồi gỡ nó trừ khi hành động trả về `false`), `left()` (số mili giây còn lại, `null` khi nó ở lại) và `shown()` (false trong một tick, cho hiệu ứng vào).

## API

`createToaster({ placement?, max?, duration? })` trả về `{ show, info, success, warning, error, update, dismiss, toasts, options }`. Trang component [Notification](/components/notification#api) liệt kê mọi tùy chọn và trường của toast; ở đây chúng giống hệt.

### Props của `Toaster`

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `toaster` | `ToasterStore` | | Bắt buộc: store cần vẽ. |
| `render` | `(toast: Toast, control: ToastControl) => Element` | | Bắt buộc: vẽ một toast. |
| `width` | `number` | `560` | Chiều rộng của một toast và của một chồng. |
| `gap` | `number` | `16` | Khoảng cách giữa các toast. |
| `margin` | `number` | `48` | Khoảng cách tới các cạnh stage. |
| `layer` | `number` | `20` | Xếp chồng: trên dialog (`0`) và tooltip (`10`). |
| `motion` | `Motion` | | Khi có, `shown()` bật lên một tick sau khi toast được mount. |

## Trạng thái

Một toast đang chờ (nhiều hơn `max` ở vị trí của nó), đang hiện, hoặc đã đi. `left()` đếm ngược khi nó hiện và dừng khi focus ở bên trong nó.

## Focus và phím remote

Toast không bao giờ nhận focus, trừ khi toast có `focus: true`. Khi focus ở trong một toast, **Back** hoặc **Escape** gỡ nó (`"user"`) và focus quay về node đã có nó trước đó, hoặc nếu node đó không còn thì về phần tử focus được gần nhất còn hiện; trong lúc đó bộ hẹn giờ của nó chờ. Focus bị mất chỗ (hộp thoại của nó đã đóng) không bao giờ rơi vào một toast.

## Chuột và con trỏ

Các chồng chỉ chiếm phần diện tích mà các toast của chúng che. Một cú click chuyển focus vào một toast, giữ bộ hẹn giờ của nó; khi nó đi, focus quay lại. Chỉ rê chuột thì không chuyển focus.

## Cảm ứng

Một cú chạm tới các nút của toast như mọi nút khác.

## Trợ năng

Mỗi toast mới được đọc lên một lần bằng `toastAnnouncement`: `"Error"` hoặc `"Warning"` cho các loại đó, rồi tới tiêu đề và thông điệp. Lỗi và cảnh báo ngắt lời; các loại khác chờ. Các lần cập nhật không được đọc lên.

## Adapter

`Overlay` (một cái cho mỗi vị trí, ở `layer`), `FocusScope` (cho focus bên trong một toast và Back), `viewport()` và `activeNode()`: các module `overlay` và `focusScope` của `@tv-ui/adapter-solidtv`.

## Theme token

Không có.
