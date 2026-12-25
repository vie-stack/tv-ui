---
title: Khung chờ cho chữ
description: Extension tự chọn hiện một thanh bo góc ở chỗ của mỗi dòng chữ chưa được vẽ, theo màu khung chờ của theme với một vệt sáng nhẹ, rồi thay bằng chữ thật ngay tại chỗ.
group: Guide
order: 1.8
---

Trên canvas, chữ chưa sẵn sàng thì không vẽ gì, nên chỗ của nó trống cho đến lúc đó. Extension tự chọn `textSkeleton` lấp chỗ ấy bằng các thanh: mỗi dòng một thanh, rộng bằng dòng chữ, cao bằng chữ, theo màu khung chờ của theme. Khi chữ sẵn sàng, nó hiện ra đúng chỗ đó và không gì trên trang xê dịch.

<tv-preview name="app/text-skeleton/usage"></tv-preview>

Bản xem trước giữ phông chữ lại ba giây để bạn thấy được các thanh. Trong ứng dụng chúng chỉ hiện vài khung hình.

## Vì sao chữ có thể trống

- **`@tv-ui/adapter-viestack`**: @js-stack/renderer vẽ mỗi dòng chữ một lần vào texture, mỗi khung hình chỉ vài mili giây, để việc cuộn không mất khung hình. Khi một màn hình mang tới nhiều chữ mới cùng lúc, hoặc thiết bị chậm vẽ một dòng mất lâu, các dòng cuối đến muộn vài khung hình. Tiêu đề và phụ đề của một thẻ còn chờ nhau để hiện cùng lúc.
- **`@tv-ui/adapter-solidtv`**: @solidtv/renderer vẽ chữ ngay khi phông của nó tải xong, và trước đó không vẽ gì. `startSolidTV` tải phông trước khung hình đầu, nên ở đó các thanh chỉ hiện với phông được tải sau, hoặc trong ứng dụng vẽ trước khi có phông.

## Cách dùng

Đưa cho extension theme mà khung của ứng dụng nhận, và thêm nó vào hàm khởi động:

```tsx
import { startVieStack } from "@tv-ui/app/viestack";
import { liveTheme } from "@tv-ui/component/theme/live";
import { textSkeleton } from "@tv-ui/adapter-viestack/text-skeleton";

const theme = liveTheme(() => themes[themeName()]);
const { render } = await startVieStack({ theme, add: [textSkeleton(theme)] });
```

Với [theme trực tiếp](/components/theme#đổi-theme-khi-app-đang-chạy), chuyển giữa tối và sáng sẽ đổi màu các thanh ngay tại chỗ. Với `@tv-ui/adapter-solidtv`, import nó từ `@tv-ui/adapter-solidtv/text-skeleton` và thêm vào `add` của `startSolidTV` theo cùng cách.

## Tùy chọn

`textSkeleton(theme, options)`:

| Tùy chọn | Kiểu | Mặc định | Tác dụng |
| --- | --- | --- | --- |
| `shimmer` | `boolean` | `true` | Một vệt sáng nhẹ lướt qua các thanh. Với `false`, chúng đứng yên. Vệt sáng tắt khi giảm chuyển động: cài đặt của nền tảng, hoặc `motion.reduced` của theme. |

Giao diện lấy từ theme: các thanh dùng `skeletonColor(theme)` (`colors.secondary`) như mọi khung chờ của bộ kit, vệt sáng dịch màu đó 8% về phía `colors.foreground`, và góc bo dùng `radius.sm`, tối đa 6 pixel.

## Những gì được giữ nguyên

- **Bố cục.** Với `@tv-ui/adapter-viestack`, chữ được dàn trước khi vẽ, nên thanh rộng đúng bằng dòng của nó. Với `@tv-ui/adapter-solidtv`, các dòng được đo bằng phông mặc định của ứng dụng cho đến khi có dữ liệu của chính phông đó (bằng một phông của trình duyệt khi chưa có phông nào): chiều cao theo `lineHeight`, số dòng theo `width` và `maxLines`. Khi hiện ra, một dòng có thể rộng hoặc hẹp hơn thanh của nó một chút, và một đoạn dài không có `maxLines` có thể nhiều hay ít hơn một dòng.
- **Tiêu điểm.** Các thanh không nhận tiêu điểm hay cú nhấn. Phần tử điều khiển quanh chữ giữ cả hai.
- **Ảnh.** Ảnh của thẻ có khung chờ riêng ([Card](/blocks/card)). Extension này chỉ dành cho chữ.

Chữ mà dữ liệu còn đang tải từ mạng thì chưa có dòng nào, nên không có thanh: hãy vẽ một [Skeleton](/components/skeleton) hoặc một khung chờ của trang cho nó.

## Rút ngắn thời gian trống cho mọi ứng dụng

Hai thay đổi rút ngắn thời gian trống mà không cần bật gì:

- @js-stack/renderer dành riêng thời gian trong mỗi khung hình cho chữ trên màn hình, nên ảnh và việc dàn trang không dùng hết phần của chữ.
- [`tvApp({ adapter: "viestack" })`](/docs/new-app#phông-chữ) tải trước phông mặc định từ phần head của trang, nên phông tải song song với script chứ không phải sau chúng.

## Kích thước

Đây là một module riêng, ứng dụng không import thì không chứa gì của nó. Khi dùng, ứng dụng tăng khoảng 0,8 kB gzip với `@tv-ui/adapter-viestack` (tính cả phần của renderer) và 1,4 kB với `@tv-ui/adapter-solidtv`.
