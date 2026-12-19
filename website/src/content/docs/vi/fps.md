---
title: Bộ đếm FPS
description: Bộ đếm FPS tùy chọn từ @tv-ui/app/fps - số khung hình mỗi giây, tốc độ thấp nhất và khung hình dài nhất, do renderer vẽ ở một góc của stage, trên mọi adapter, bật tắt lúc chạy.
group: Guide
order: 1.6
---

`FpsMeter` từ `@tv-ui/app/fps` cho thấy ứng dụng chạy mượt đến đâu trên thiết bị trước mặt bạn: số khung hình mỗi giây trong giây vừa qua, rồi tốc độ thấp nhất và khung hình dài nhất trong hai giây vừa qua, và tùy chọn một biểu đồ khung hình dài nhất của từng lúc. Nó do renderer vẽ như phần còn lại của ứng dụng (không có phần tử trang nào), ở một góc của stage, phía trên ứng dụng. Nó chạy trên mọi adapter, và ứng dụng không import nó thì không mang chút mã nào của nó.

<tv-preview name="app/fps/usage"></tv-preview>

## Cách dùng

Đặt nó cuối cùng trong khung của ứng dụng, để nó vẽ phía trên các màn hình. `enabled` bật tắt nó lúc chạy và `position` di chuyển nó; cả hai đều theo prop.

```tsx
import { createSignal } from "solid-js";
import { AppFrame } from "@tv-ui/app/frame";
import { FpsMeter } from "@tv-ui/app/fps";

const [showFps, setShowFps] = createSignal(
  new URLSearchParams(location.search).has("fps"),
);

render(() => (
  <AppFrame>
    <Home />
    <FpsMeter enabled={showFps()} position="top-right" />
  </AppFrame>
));
```

Màn hình cài đặt có thể giữ lựa chọn này theo cùng cách: một công tắc gọi `setShowFps`, lưu ở nơi ứng dụng giữ cài đặt của nó.

## Nó hiện gì

- **`60 fps`**: số khung hình mỗi giây trong giây vừa qua, xanh lá từ 55, vàng hổ phách từ 30, đỏ khi thấp hơn.
- **`min 52 · 33.4 ms`**: tốc độ thấp nhất của mọi phần tư giây, và khung hình dài nhất, trong hai giây vừa qua. Một khung hình dài đơn lẻ (giật khi một dãy thẻ cuộn, một ảnh được giải mã trên luồng chính) hiện ở đây kể cả khi trung bình vẫn cao.
- **Biểu đồ** (`graph`): mỗi phần tư giây một cột, chiều cao là khung hình dài nhất của phần tư giây đó (đỉnh là 50 ms), xanh lá khi trong một khung hình 60 Hz, vàng hổ phách khi trong hai, đỏ khi quá. Các cột quét từ trái sang phải, với một khoảng trống sau cột mới nhất.

<tv-preview name="app/fps/graph"></tv-preview>

Bộ đếm đo các khung hình mà nền tảng gọi ứng dụng: đồng hồ khung hình của adapter khi nó có (của extension `motion`), nếu không thì animation frame của trình duyệt. Một khung hình mà ứng dụng giữ bận (layout, một effect dài, tải ảnh lên) làm khung hình kế tiếp đến muộn, và bộ đếm hiện điều đó.

## Chi phí

Đếm một khung hình chỉ là vài phép cộng vào các mảng tạo một lần: không tạo object nào mỗi khung hình. Các con số đổi bốn lần mỗi giây (`interval`), nên renderer chỉ vẽ một dòng chữ ngắn vài lần mỗi giây, và biểu đồ đổi hai cột ở mỗi lần báo. Khi tắt, nó không vẽ gì và không chạy vòng lặp khung hình nào. Nó không nhận tiêu điểm và để con trỏ đi xuyên qua.

Trong bundle nó thêm khoảng 1,1 KB gzip, kể cả biểu đồ (ứng dụng `app-fps` của kiểm tra kích thước, so với `app-frame`); ứng dụng không import `@tv-ui/app/fps` không trả gì, và kiểm tra kích thước bảo đảm điều đó.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Hiện bộ đếm. Khi tắt, nó không vẽ gì và không chạy vòng lặp khung hình. Theo prop. |
| `position` | `"top-left" \| "top-right" \| "bottom-left" \| "bottom-right"` | `"top-right"` | Góc nó nằm. Theo prop. |
| `inset` | `number` | `24` | Khoảng cách giữa bảng và các mép stage, tính bằng pixel stage. |
| `graph` | `boolean` | `false` | Thêm biểu đồ khung hình dài nhất của từng khoảng. Đọc một lần. |
| `interval` | `number` | `250` | Các con số đổi bao lâu một lần, tính bằng mili giây. Đọc một lần. |
| `window` | `number` | `2000` | Tốc độ thấp nhất và khung hình dài nhất nhìn lại bao xa, tính bằng mili giây. Đọc một lần. |
| `onReport` | `(stats: FrameStats) => void` | | Được gọi với mỗi lần báo (`fps`, `minFps`, `worstMs`, `lastWorstMs`), cùng một object được cập nhật tại chỗ: để ghi log hoặc gửi đi đâu đó. |

Phần tính toán là `createFrameMeter` trong `@tv-ui/core`, một hàm thường: gọi `frame(time)` mỗi khung hình một lần và đọc `stats` khi nó trả về `true`, để tự dựng bộ đếm của riêng bạn.

## Chuột và con trỏ

Bộ đếm là trơ: một cú click hay chạm lên nó đến được thứ bên dưới, và chuột không bao giờ hover nó. Nó không chứa phần tử nhận tiêu điểm nào, nên phím của remote không bao giờ đến nó.

## Adapter

| | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-viestack` |
| --- | --- | --- |
| Do renderer vẽ | có | có |
| Phía trên ứng dụng (`overlay` của adapter) | có | có |
| Không có `overlay`: ở nơi nó được đặt, cuối cùng trong khung | có | có |
| Khung hình từ đồng hồ của adapter (`motion`), nếu không thì của trình duyệt | có | có |
