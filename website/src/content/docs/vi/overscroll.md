---
title: Kéo quá mép
description: Hiệu ứng dây thun tự chọn ở hai đầu danh sách - ngón tay, chuột kéo hay trackpad kéo danh sách quá điểm đầu hoặc cuối, để lộ khoảng trống ở đó, rồi bật về khi thả tay; một cú vuốt mạnh chạm tới cuối thì nảy ra một chút rồi dừng.
group: Guide
order: 1.75
---

Mặc định, danh sách dừng hẳn ở điểm đầu và điểm cuối: kéo, vuốt mạnh, cuộn trackpad hay lăn chuột tới một đầu thì không đi thêm được nữa. Extension tự chọn `overscroll` cho con trỏ kéo danh sách quá hai đầu của nó. Kéo càng xa, danh sách càng đi ít, tối đa một phần tư khung nhìn của danh sách, và phần quá mép để trống. Khi thả tay, danh sách bật về đúng mép của nó, mượt mà và không vọt qua. Một cú vuốt mạnh chạm tới một đầu thì nảy ra một chút rồi dừng ở đó.

<tv-preview name="app/overscroll/usage"></tv-preview>

## Cách dùng

Thêm extension một lần, cạnh các extension khác trong phần khởi động của ứng dụng. Nó dựa trên kéo để cuộn và con lăn, mà các hàm khởi động của `@tv-ui/app` đã bật sẵn:

```tsx
import { overscroll } from "@tv-ui/adapter-viestack/overscroll";

const { render } = await startVieStack({
  add: [overscroll()],
});
```

Với `@tv-ui/adapter-solidtv`, import nó từ `@tv-ui/adapter-solidtv/overscroll` và thêm vào `add` của `startSolidTV` theo cùng cách. Cả hai adapter nảy giống nhau và qua cùng bộ spec chung.

Để danh sách chỉ nảy khi ngón tay cuộn nó, như danh sách của chính điện thoại, dùng `input: "touch"`; để chỉ thêm trên thiết bị có màn hình cảm ứng, chỉ thêm nó ở đó:

```tsx
import { hasTouch } from "@tv-ui/app";
import { overscroll } from "@tv-ui/adapter-viestack/overscroll";

const { render } = await startVieStack({
  add: hasTouch() ? [overscroll({ input: "touch" })] : [],
});
```

Trên máy tính, trackpad và chuột kéo mặc định đã nảy; con lăn chuột thì dừng ở mép. Để nảy ở mọi nơi trừ TV (remote vốn không bao giờ kéo danh sách quá mép) và không tải gì ở đó:

```tsx
import { isTV } from "@tv-ui/app";

const { render } = await startVieStack({
  add: isTV()
    ? []
    : [(await import("@tv-ui/adapter-viestack/overscroll")).overscroll()],
});
```

## Tùy chọn

| Tùy chọn | Kiểu                 | Mặc định | Tác dụng |
| -------- | -------------------- | -------- | -------- |
| `all`    | `boolean`            | `true`   | Mọi danh sách đều nảy trừ khi nó đặt `overscroll={false}`. Với `false`, chỉ những danh sách đặt `overscroll` mới nảy. |
| `input`  | `"any" \| "touch"` | `"any"`  | Những con trỏ kéo được danh sách quá mép: `"any"` là ngón tay, bút, chuột kéo và trackpad; `"touch"` chỉ là ngón tay hoặc bút, còn chuột và con lăn dừng ở mép. |
| `limit`  | `number`             | `0.25`   | Quãng xa nhất danh sách đi quá mép, tính theo phần của khung nhìn. |

## Từng danh sách

Prop `overscroll` của một danh sách đặt lại thiết lập của ứng dụng:

```tsx
<List orientation="vertical" overscroll={false}>
  …
</List>;
```

`overscroll={false}` giữ danh sách ở mép; `overscroll` cho nó nảy khi `all` của ứng dụng là `false`. Không có extension thì prop không làm gì.

<tv-preview name="app/overscroll/perList"></tv-preview>

## Những gì thay đổi

- **Chỉ con trỏ.** Ngón tay hay chuột kéo (khi bật kéo để cuộn), cú vuốt mạnh sau đó, và trackpad kéo được danh sách quá mép. Phím remote thì không bao giờ: trên TV, danh sách cuộn theo focus vẫn dừng ở mép như trước, và một phím đưa ngay danh sách đang quá mép về lại mép. Con lăn chuột cũng dừng ở mép.
- **Dây thun.** Quá mép, mỗi pixel kéo làm danh sách đi ít hơn: lúc đầu khoảng một nửa, rồi ngày càng ít, không bao giờ quá `limit` của khung nhìn. Thả tay, danh sách bật về bằng một lò xo tắt dần tới hạn trong khoảng nửa giây, theo khung hình của adapter, mỗi khung gần mép hơn và không bao giờ vọt qua.
- **Vuốt mạnh.** Một cú lướt chạm tới một đầu đi tiếp quá mép với tốc độ nó đang có, tối đa nửa giới hạn, rồi bật về.
- **Trackpad.** Cuộn quá mép, danh sách theo trackpad như dây thun khi ngón tay còn kéo. Trang web không được báo lúc nhấc tay, chỉ nhận đà cuộn mà hệ thống gửi sau đó, gồm những sự kiện nhỏ dần: danh sách bật về ngay khi chúng nhỏ dần, hoặc khi sự kiện ngừng, và phần đà còn lại không làm gì di chuyển, nên danh sách không bao giờ bị giữ căng. Một cú vuốt có đà chạm tới một đầu thì nảy ở đó một lần, như một cú vuốt mạnh. Kéo tiếp, đổi chiều hay dừng lại bắt đầu một cử chỉ mới.
- **Con lăn chuột.** Nó dừng ở mép, không giãn và không nảy. Trang web không được cho biết thiết bị nào tạo ra một sự kiện wheel, nên extension so số pixel với delta kiểu cũ (`wheelDelta`) của sự kiện đó: chỉ với trackpad hai số này mới khớp nhau, còn con lăn gửi theo dòng, hoặc theo nấc 120 bên cạnh số pixel do hệ thống tự tính. Phải có hai sự kiện liên tiếp chắc chắn là của trackpad thì một cử chỉ mới kéo được danh sách; cử chỉ không phân biệt được thì dừng ở mép như con lăn. Chuột cuộn bằng cảm ứng (Magic Mouse của Apple), hoặc chuột có driver riêng biến con lăn thành cuộn mượt, gửi đúng những gì trackpad gửi nên nảy như trackpad.
- **Danh sách lồng nhau.** Chỉ danh sách đang được kéo mới nảy. Một lần kéo thuộc về danh sách trong cùng theo trục của nó, nên kéo ngang ở cuối một hàng thẻ thì hàng đó nảy còn trang đứng yên, và kéo dọc trên hàng thẻ thì trang nảy. Một cử chỉ trackpad ở lại với danh sách nó bắt đầu, nên cũng chỉ theo một trục: phần lệch sang trục kia không làm danh sách nào khác di chuyển; cử chỉ mới trên một danh sách đã ở mép thì chuyển sang danh sách bao quanh, như khi không có overscroll, và chỉ nảy danh sách trong cùng khi mọi danh sách ở đó đều đã tới mép.
- **Mép giữ nguyên chỗ.** Những cú vuốt nối tiếp nhau ở một mép, mỗi cú nhấn xuống khi danh sách còn đang bật về từ cú trước, kéo danh sách từ chỗ nó đang hiện rồi để nó bật về đúng mép đó: không bao giờ đẩy nó ra xa thêm, kể cả khi bật `scrollPastEnd` (danh sách mà phím được cuộn quá mép cuối).
- **Mỗi lần một ngón.** Ngón chạm xuống sau cùng điều khiển, và một ngón đang nằm yên nhường cho ngón đang di chuyển, nên một ngón cái tì trên màn hình, hay chạm xuống trước khi ngón kia nhấc lên, không bao giờ giữ trang đứng yên. Khi ngón khác tiếp quản, lần kéo trước được thả tại đó (danh sách đang quá mép thì bật về) và không gì được nhấn, nên danh sách không bao giờ chạy theo hai ngón hay nhảy từ ngón này sang ngón kia. Thao tác chụm hai ngón của trình xem ảnh vẫn nhận cả hai.
- **Phần còn lại giữ nguyên.** Vị trí cuộn mà bộ nhớ focus, thanh cuộn và các phím đọc trở về mép ngay khi danh sách bật về; một lần kéo bắt được danh sách đang bật về thì tiếp quản nó từ chỗ nó đang hiện. Kéo để đóng dialog hay sheet, kéo ngăn điều hướng, vuốt hero và các cử chỉ của trình xem ảnh là những lần nhấn riêng và không làm danh sách nảy. Giảm chuyển động (reduced motion) sẽ tắt nó.

## Kích thước

Nó là một module riêng. Ứng dụng không import nó thì không mang theo gì, không một byte: kéo để cuộn và con lăn không hề biết đến nó. Nó tự theo dõi cùng những lần kéo và lăn đó, và chỉ di chuyển danh sách khi đã quá mép, nơi kéo để cuộn giữ danh sách đứng yên. Khi dùng, ứng dụng tăng khoảng 2,7 đến 3 kB gzip, tùy adapter.
