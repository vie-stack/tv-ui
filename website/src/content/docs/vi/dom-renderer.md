---
title: Renderer DOM
description: Một đầu ra tùy chọn của @js-stack/renderer, ghi cùng các node vào phần tử DOM thay vì WebGL. Canvas vẫn là mặc định cho mọi ứng dụng; DOM chỉ là lựa chọn cho ai muốn dùng.
group: Guide
order: 2.6
---

`@tv-ui/adapter-viestack` vẽ qua [@js-stack/renderer](/docs/adapter-viestack). Mặc định renderer đó vẽ bằng WebGL vào một canvas, trên mọi thiết bị, kể cả TV. `@js-stack/renderer/dom` là đầu ra thứ hai, tùy chọn, của cùng renderer: `createDomRenderer` giữ nguyên cây node, cách bố cục và cách đo chữ, và mỗi khung hình ghi những node đã đổi vào các phần tử DOM đặt tuyệt đối thay vì các quad. Adapter, các component và mọi extension chạy trên nó mà không đổi gì.

Không có gì tự chuyển sang nó. Không ứng dụng, hàm khởi động hay preset nào chọn nó: ứng dụng nào muốn thì tự yêu cầu.

## Khi nào dùng

- Một trang mà công cụ của trình duyệt có ích hơn tốc độ: xem từng phần tử trong developer tools, cách trình duyệt vẽ chữ và phóng to.
- Thiết bị hay trình duyệt không có WebGL, hoặc WebGL không ổn định.
- Bài kiểm thử đọc trang dưới dạng phần tử (bộ kiểm thử dùng chung của adapter chạy trên nó, xem bên dưới).

Trên TV hãy giữ canvas. Trên một TV Samsung (Tizen 5.5), giữ phím đi qua một trang nhiều hàng poster vẽ được 12 đến 27 khung hình mỗi giây với DOM, so với 44 đến 52 với canvas.

## Bật lên

`startVieStack` nhận hàm tạo renderer qua `createRenderer` (đọc một lần). Không có nó, ứng dụng vẽ bằng WebGL như trước:

```tsx
import { createDomRenderer } from "@js-stack/renderer/dom";
import { startVieStack } from "@tv-ui/app/viestack";
import { darkTheme } from "@tv-ui/component";

const { render } = await startVieStack({
  theme: darkTheme,
  createRenderer: createDomRenderer,
});
```

Không dùng `@tv-ui/app` thì tạo renderer và đưa cho `render` của adapter:

```tsx
import { createDomRenderer } from "@js-stack/renderer/dom";
import { render } from "@tv-ui/adapter-viestack";

const renderer = createDomRenderer({
  target: document.getElementById("stage")!,
  width: 1920,
  height: 1080,
});
render(() => <App />, renderer);
```

Renderer đặt phần tử gốc của nó, tức sân khấu, vào `target` (mặc định là body) và thêm CSS của nó vào trang một lần (cũng có trong `@js-stack/renderer/dom.css`). CSS cố định, được biên dịch lúc build gói, không dùng cascade layer, nên trình duyệt của TV cũ đọc được; không có thư viện style nào chạy trong trang.

## Chi phí

Ứng dụng không import `@js-stack/renderer/dom` không mang theo gì của nó: gốc của `@js-stack/renderer` và các subpath khác giữ nguyên từng byte dù có nó hay không, và bước kiểm tra kích thước của renderer báo lỗi nếu ứng dụng nào ngoài ứng dụng của chính nó chứa nó. Ứng dụng import nó nhận khoảng 7,5 KB gzip cho đầu ra DOM và không có mã WebGL nào.

## Giới hạn

| Mục                | Trên đầu ra DOM                                                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Live texture       | Chưa vẽ: một `LiveTexture` (canvas động, bitmap, video) không hiện gì.                                                                         |
| Backdrop           | Làm mờ bằng CSS `backdrop-filter`, cần Chrome 76 trở lên. Trình duyệt cũ hơn vẽ màu đặc của chính hộp và báo `onActive(false, "unsupported")`. |
| Tốc độ trên TV     | Chậm hơn canvas: mỗi node đổi là một phần tử trình duyệt phải bố cục và vẽ lại.                                                                |
| Số phần tử         | Nhiều phần tử DOM hơn hẳn canvas: gần một phần tử cho mỗi node (hộp, dòng chữ, ảnh), nên trang lớn tốn bộ nhớ của trình duyệt.                 |
| Vùng cắt có bo góc | Cắt theo góc bo, như CSS `overflow: hidden` với `border-radius`.                                                                               |
| Preload            | Không làm gì: trình duyệt tải ảnh khi phần tử của nó được tạo.                                                                                 |

Đổi kích thước cửa sổ (`@tv-ui/adapter-viestack/live-viewport`) vẫn chạy: phần tử sân khấu nhận kích thước mới.

## Đã kiểm thử

Bộ kiểm thử dùng chung của adapter, tương thích và tính năng, cũng chạy trên đầu ra DOM (trên happy-dom), là lượt thứ hai trong CI:

```bash
pnpm test:dom
```

`TV_RENDERER=dom` biến sân khấu kiểm thử của adapter thành một renderer DOM và sau mỗi khung hình kiểm tra các phần tử của trang khớp với cây node.
