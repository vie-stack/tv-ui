---
title: PictureViewer
description: Ảnh toàn màn hình, từng ảnh một, chuyển bằng Trái và Phải của remote, vuốt, chụm và kéo bằng ngón tay, hoặc kéo và nhấp đúp bằng chuột.
group: Block
order: 56
---

`PictureViewer` hiện các ảnh của một bộ sưu tập, từng ảnh một, mỗi ảnh vừa khít trong stage và giữ nguyên tỉ lệ, với bộ đếm và dòng gợi ý bên dưới. Trên TV, Trái và Phải chuyển sang ảnh trước và sau. Với extension `gestures` của adapter, ngón tay vuốt từ ảnh này sang ảnh kế, chụm để phóng to quanh điểm chụm, chạm hai lần để phóng to tại điểm chạm rồi thu lại, và kéo một ảnh đang phóng to; chuột thì kéo, nhấp đúp, và phóng to bằng Ctrl với con lăn (cú chụm trên trackpad). Nút đóng hiện ra khi dùng ngón tay và chuột.

## Import

```tsx
import { PictureViewer, type ViewerPicture } from "@tv-ui/block/picture-viewer";
// Ngón tay và chuột: extension gestures của adapter.
import { gestures } from "@tv-ui/adapter-solidtv/gestures";
```

Block có subpath riêng, nên ứng dụng không import nó thì không mang mã của nó. Cử chỉ là một extension của adapter (`@tv-ui/adapter-solidtv/gestures` hoặc `@tv-ui/adapter-viestack/gestures`): ứng dụng TV không dùng nó chỉ có các phím và không mang mã cảm ứng nào.

```tsx
// @tv-ui/adapter-solidtv
const { render } = createRendererWith([overlay, motion, gestures]);
// @tv-ui/adapter-viestack, hoặc các hàm start của @tv-ui/app
startVieStack(App, { extensions: [overlay, image, motion, gestures] });
```

## Cách dùng

<tv-preview name="block/picture-viewer/usage"></tv-preview>

```tsx
const [index, setIndex] = createSignal(0);

<PictureViewer
  autofocus
  pictures={stills.map((s) => ({
    src: `${IMAGES}/w1280${s.path}`,
    zoomSrc: onTV ? undefined : `${IMAGES}/original${s.path}`,
    width: s.width,
    height: s.height,
  }))}
  index={index()}
  onIndexChange={setIndex}
  counter={(n, total) => `Ảnh ${n} / ${total}`}
  onClose={close}
/>;
```

Đặt nó trong một `Layer` (từ `@tv-ui/base`) toàn màn hình có `trap` và `onBack`, để Back đóng nó và focus quay về thẻ đã mở nó.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `pictures` | `readonly ViewerPicture[]` | bắt buộc | `{ src, width, height, zoomSrc?, label? }` cho mỗi ảnh. `width` và `height` là kích thước riêng của ảnh (chỉ tỉ lệ của chúng có ý nghĩa): hình dạng ảnh được biết trước khi ảnh tải xong. |
| `index` | `number` | | Ảnh đang hiện (controlled). |
| `defaultIndex` | `number` | `0` | Ảnh đầu tiên khi không có `index`. Đọc một lần. |
| `onIndexChange` | `(index: number) => void` | | Một ảnh khác đã dừng lại: một phím, một cú vuốt hay một cú kéo. |
| `onZoomChange` | `(scale: number) => void` | | Mức phóng của ảnh đang hiện đổi (1 là vừa khít), trong lúc nó chuyển động. |
| `onClose` | `() => void` | | Nút đóng (hiện cho ngón tay và chuột). Không có nó thì không có nút. |
| `closeLabel` | `string` | `"Close"` | Điều nút đóng đọc lên. |
| `counter` | `(n, total) => string` | `"1 / 40"` | Bộ đếm trước dòng gợi ý. |
| `hints` | `ViewerHints` | | Các chữ của dòng gợi ý: `keys` (`"previous / next"`, sau icon hai mũi tên), `close` (`"Back close"`), `touch`, `mouse`. Gợi ý cho ngón tay và chuột, sau bộ đếm, xuống dòng ở bề ngang của stage trừ hai lề, mỗi dòng canh giữa, và ảnh chừa chỗ cho mọi dòng: một câu dài bằng ngôn ngữ khác vẫn nằm trong màn hình một điện thoại cầm dọc. |
| `defaultInput` | `"keys" \| "touch" \| "mouse"` | `"keys"` khi viền focus đang hiện, không thì `"mouse"` | Dòng gợi ý và nút đóng bắt đầu cho kiểu nhập nào; một cú nhấn hay một phím đổi nó. |
| `maxZoom` | `number` | `4` | Mức phóng lớn nhất. |
| `wheelZoom` | `boolean` | `false` | Con lăn thường cũng phóng quanh con trỏ, mượt, như trình xem ảnh trên máy tính; nó không bao giờ chuyển sang ảnh khác. Dành cho chuột trên máy tính: tắt trên TV và màn hình cảm ứng. |
| `inset` | `number` | lề hai bên | Khoảng trống quanh một ảnh khi đứng yên (`sideInset`: 64 trên stage 1920, ít hơn trên điện thoại). |
| `width` | `number` | chiều rộng stage | `useViewport()`. |
| `height` | `number` | chiều cao stage | |
| `autofocus` | `boolean` | | Nhận focus khi hiện ra. |

## Cử chỉ

| Kiểu nhập | Tác dụng |
| --- | --- |
| Ngón tay vuốt, chuột kéo | Ảnh đi theo, ảnh kế bên cạnh nó. Thả ra khi đã quá một phần ba chiều rộng, hoặc vuốt nhanh, thì chuyển ảnh; không thì bật về. Trước ảnh đầu và sau ảnh cuối, một dây chun giữ nó lại. |
| Hai ngón tay | Phóng từ 1× đến 4× quanh điểm giữa hai ngón; ảnh đi theo khi chúng di chuyển. Quá giới hạn thì dây chun giữ lại, và nó trở về khi nhấc ngón. |
| Chạm hai lần, nhấp đúp | 2.5× tại điểm đó, hoặc về lại 1×. |
| Một ngón hoặc chuột trên ảnh đã phóng | Kéo ảnh, mép ảnh không bao giờ lọt vào trong stage. Chỉ chuyển ảnh khi đã kéo tới mép ảnh, và một cú hất làm ảnh trôi tiếp. |
| Ctrl và con lăn (cú chụm trên trackpad) | Phóng quanh con trỏ, và trang không phóng to. Con lăn thường kéo một ảnh đã phóng. |
| Con lăn, với `wheelZoom` | Lăn lên phóng to, lăn xuống thu nhỏ quanh con trỏ, từ 1× đến `maxZoom`, mượt; điểm dưới con trỏ đứng yên dưới nó. Không bao giờ chuyển sang ảnh khác. |

Các lần chạm của ngón tay được đọc mỗi khung hình một lần, trễ một mẫu (`resample` của core, như khi kéo một danh sách), nên ảnh chuyển động đều dù trình duyệt của điện thoại gửi chúng thưa hay dày. Chuyển sang ảnh khác thì mức phóng trở về 1.

## Tải ảnh

Ảnh trước và sau ảnh đang hiện được vẽ ngay ngoài mép stage (`pictureSpacing`), nên renderer đã có chúng khi một cú vuốt hay một phím đưa chúng vào: chuyển ảnh không bao giờ hiện một ô trống. Một ảnh hiện màu skeleton cho đến khi tải xong, và không bao giờ hiện lại sau đó: một lần phóng to (chụm hai ngón, chạm hai lần, Ctrl và con lăn) vẽ ảnh đã có lớn hơn, bằng `scale` của ô, không bao giờ ở một kích thước mới, nên renderer không xin lại ảnh ở mỗi khung hình của lần phóng. Khi phóng xong, renderer có thể vẽ ảnh nét hơn ở kích thước nó hiện, và chỉ thay vào khi ảnh đó đã đủ. Ảnh được phóng to sẽ tải `zoomSrc` một lần, đè lên ảnh nhỏ, ảnh nhỏ vẫn hiện cho đến khi ảnh lớn xong; bỏ `zoomSrc` trên TV để bộ nhớ của nó được rảnh.

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Nút đóng `$focus` | Màu nền focus của theme (một control dạng nút: không viền, không phóng to). |
| Nút đóng khi hover, khi nhấn | Nền được pha màu; ngón tay nhấn thì pha đậm thêm một bậc. |
| Đang phóng | Con trỏ thành `grab` trên ảnh. |

## Focus và phím remote

- **Trái / Phải** chuyển sang ảnh trước và sau, có trượt (tức thì khi giảm chuyển động). Giữ phím thì đi tiếp từ ảnh đã tới.
- Các phím khác đi tiếp tới thứ chứa viewer: `onBack` của một `Layer` đóng nó.
- Focus nằm trên một box không có kích thước giữ các phím; nút đóng nhận một cú nhấp hay một cú chạm.

## Chuột và con trỏ

Với extension `gestures` của adapter, chuột kéo giữa các ảnh, nhấp đúp để phóng, kéo một ảnh đã phóng và phóng bằng Ctrl với con lăn, hoặc chỉ con lăn khi có `wheelZoom` (ứng dụng trên máy tính bật nó cho con trỏ chính xác); khi đó dòng gợi ý nói như vậy, và nút đóng hiện ra. Không có extension, các ảnh không nhận cú nhấn nào, và các phím vẫn chạy như trên TV.

## Khả năng tiếp cận

Viewer đọc bộ đếm và `label` của ảnh: "Picture 2 of 5, Dune Sea", lại đọc mỗi lần chuyển ảnh.

## Token theme

`colors.secondary` (màu skeleton, nền nút đóng), `foreground`, `mutedForeground`; `typography.sm`; `spacing.xs`, `md`, `lg`, các bậc của lề hai bên; `radius.md`, `full`; màu nền focus.
