---
title: Cuộn bằng lò xo
description: Lò xo tự chọn cho lần cuộn mà phím remote gây ra trên một danh sách - phím giữ lướt đều thay vì dừng rồi giật theo từng phím trên TV chậm, với thời gian dừng ứng dụng đặt một lần và từng danh sách có thể đặt lại.
group: Guide
order: 1.7
---

Mặc định, mỗi phím remote dời focus sẽ cuộn danh sách của nó bằng một lần ease 250 ms. Trên thiết bị nhanh thì trông mượt. Trên TV chậm, phím giữ gửi phím mới trước khi lần ease trước kịp xong: mỗi lần ease lại bắt đầu từ chỗ đứng yên, nên trang dừng rồi giật tới, hết phím này đến phím khác.

Extension tự chọn `springScroll` chạy các lần cuộn đó bằng một lò xo. Phím mới đẩy lò xo đi tiếp tới đích mới với tốc độ nó đang có, nên phím giữ lướt đều. Khi thả phím, danh sách dừng lại đúng ở hàng có focus mà không vượt qua.

## Cách dùng

Thêm extension một lần, cạnh các extension khác khi ứng dụng khởi động. `settle` là thời gian một bước của phím cần để dừng hẳn, tính bằng mili giây:

```tsx
import { scrollMargin } from "@tv-ui/adapter-viestack/scroll-margin";
import { springScroll } from "@tv-ui/adapter-viestack/spring-scroll";

const { render } = await startVieStack({
  add: [scrollMargin, springScroll({ settle: 700 })],
});
```

Với `@tv-ui/adapter-solidtv`, import nó từ `@tv-ui/adapter-solidtv/spring-scroll` và thêm vào `add` của `startSolidTV` như vậy. Hai adapter lướt giống nhau và cùng qua các spec dùng chung.

## Tùy chọn

| Tùy chọn | Kiểu                            | Mặc định | Tác dụng |
| -------- | ------------------------------- | -------- | -------- |
| `settle` | `number \| "soft" \| "firm"` | `"soft"` | Thời gian một bước của phím cần để dừng hẳn, tính bằng ms. `"soft"` là 700 (lướt chậm, mượt), `"firm"` là 400 (dừng nhanh hơn). Dài hơn thì mượt hơn trên TV chậm; ngắn hơn thì bám focus sát hơn. |
| `all`    | `boolean`                       | `true`   | Mọi danh sách đều lướt, trừ danh sách ghi `springScroll={false}`. Với `false`, chỉ danh sách ghi `springScroll` mới lướt. |
| `maxLag` | `number`                        | `400`    | Khi giữ phím, danh sách được tụt sau focus tối đa bao nhiêu pixel: phím đến càng nhanh lò xo càng cứng, nên danh sách theo kịp và dừng ngay sau khi thả phím. Khoảng một hàng của trang; `Infinity` để không giới hạn. |

## Cho từng danh sách

Prop `springScroll` của một danh sách thắng cài đặt của ứng dụng:

```tsx
<List orientation="vertical" springScroll={450}>
  …
</List>{" "}
// trang này dừng sau 450 ms
<List springScroll="firm">…</List> // rail này dừng sau 400 ms
<List springScroll={false}>…</List> // danh sách này giữ ease 250 ms
<List springScroll>…</List> // lướt theo settle của ứng dụng, kể cả khi all:
false
```

Không có extension thì prop này không làm gì.

## Những gì nó thay đổi

- **Chỉ phím remote.** Lò xo chỉ chạy cho lần cuộn mà focus của một phím thật gây ra: trang, rail và lưới. Con lăn chuột, trackpad, kéo, vuốt, Scroll Bar, click, Back và `useFocus` cuộn như trước. Khi giảm chuyển động, hoặc với danh sách tắt chuyển động, cũng không đổi gì.
- **Một phím, một bước.** Mỗi phím vẫn dời focus một mục. Lò xo không có cú nhảy bắt kịp: nó tự giới hạn độ trễ, nên phím giữ không bao giờ ném trang vọt lên trước.
- **Không vượt đích.** Một bước dừng đúng ở đích và không bao giờ vượt qua, nên hàng có focus nằm đúng khoảng chừa của nó.
- **Khung hình dài.** Một khung hình dài hơn hẳn các khung trước đó (TV chậm đang tải ảnh) đẩy lò xo đi tối đa 34 ms, hoặc gấp đôi độ dài trung bình của các khung gần đây, nên danh sách không giật: nó không đi xa hơn hai khung hình. Trên TV mà khung hình nào cũng dài, lò xo vẫn chạy đúng theo đồng hồ chứ không lướt chậm như quay chậm.
- **Giữ phím vẫn theo kịp.** Khi giữ phím, danh sách tụt sau focus tối đa `maxLag` (từ khung hình phím thứ ba), nên trên TV chậm nó dừng khoảng nửa giây sau khi thả phím, chứ không phải vài giây.
- **Khoảng chừa.** [Khoảng chừa khi cuộn](/base/list#khoảng-chừa-khi-cuộn) vẫn như khi không có lò xo. Trong một trang có lưới hiện hết các hàng cùng lúc (vài hàng của một `CardGrid`), trang giữ cả hàng đang có focus, không chỉ thẻ đang có focus, nằm giữa các khoảng chừa, di chuyển ít nhất có thể, như với các hàng ngang: một phím tới hàng nằm dưới hoặc trên các khoảng chừa đẩy trang đi đúng một hàng và khoảng cách của nó, nên lúc vào lưới, đi qua và ra khỏi lưới cũng là một lần lướt; một phím tới hàng đã hiện trọn (Lên sau Xuống, Xuống sau Lên) không làm trang di chuyển và không bao giờ đẩy trang ngược chiều; Trái và Phải trong một hàng không bao giờ làm trang di chuyển. Một danh sách cuộn trong khung cắt thấp hơn các hàng của nó thì tự cuộn: trang đưa cả khung vào một lần rồi đứng yên.
- **Hàng có focus ở giữa.** Với `align: "center"` của `scrollMargin`, trang lướt để đặt mỗi hàng có focus, một rail hay một hàng của lưới, vào giữa vùng nhìn ([Khoảng chừa khi cuộn](/base/list#khoảng-chừa-khi-cuộn)); giữ phím thì trang vẫn theo kịp như khi không có nó.
- **Vòng focus.** Một focus mask (`focusMask()`) trong trang đang trượt chạy trên lò xo của trang: vòng focus đứng yên trên màn hình khi các hàng trượt bên dưới, và chỉ dịch đúng bằng phần vị trí của thẻ đang có focus thay đổi ([Focus mask](/components/list)).
- **Danh sách đổi bố cục.** Khi một hàng lớn lên hoặc lưới tạo hàng trong lúc danh sách đang lướt, cùng lò xo đó đẩy nó đi tiếp tới đích mới.

## Kích thước

Nó là một module riêng. Ứng dụng không import nó thì không mang theo chút mã nào: lõi của adapter chỉ gọi thêm một hook khi cuộn. Khi dùng, ứng dụng trên `@tv-ui/adapter-viestack` lớn thêm khoảng 1 kB gzip.
