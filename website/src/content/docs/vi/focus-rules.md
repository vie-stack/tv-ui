---
title: Quy tắc focus
description: Cách focus di chuyển trong mọi app tv-ui - mũi tên đi tới thứ được vẽ ở phía đó, dialog giữ focus, không gì bị mất hay bị cắt - và một bài test đi hết các trang của app theo những quy tắc này.
group: Guide
order: 1.45
---

Người cầm remote thấy một viền focus trên màn hình và có bốn mũi tên trong tay. Focus phải làm đúng điều hình ảnh hứa hẹn. App khởi động bằng [`startSolidTV` hoặc `startVieStack`](/docs/new-app) theo chín quy tắc dưới đây mà không cần thiết lập gì, và [một bài test](#bài-test) kiểm tra các trang của bạn theo chúng.

## Các quy tắc

1. **Đúng một thứ có focus.** Từ phím đầu tiên trở đi, luôn có đúng một thứ giữ focus: bạn thấy nó, nó đang bật, không gì che nó, và nó hiện vẻ ngoài focus. Control không hiện gì khi có focus thì phím mũi tên không dừng ở đó.
2. **Lớp trên cùng giữ focus.** Khi một dialog, sheet, drawer hay menu đang mở, focus ở trong nó, dù phía sau có chuyện gì: một trang tải xong, một danh sách được tạo lại, một dialog bên dưới đóng. Khi nó đóng, thứ đã mở nó có lại focus, hoặc nếu thứ đó không còn thì thứ gần chỗ cũ nhất.
3. **Mũi tên đi tới thứ được vẽ ở phía đó.** Trước hết là thứ thẳng hàng (cùng hàng với Trái và Phải, ở dưới hoặc trên với Lên và Xuống). Khi không có, là thứ gần nhất xa hơn về phía đó, kể cả ở cột khác hay vùng cuộn khác. Focus chỉ đứng yên khi phía đó không có gì cả.
4. **Mũi tên ngược lại quay về.** Phải rồi Trái kết thúc ở chỗ bắt đầu.
5. **Mọi thứ đều tới được.** Chỉ bằng mũi tên, đi được từ bất kỳ control nào tới mọi control khác.
6. **Thứ có focus hiện trọn vẹn**, cùng viền của nó, không bị header cố định, dải mờ hay mép vùng cuộn che, ở hai bên cũng vậy: một hàng rộng hơn danh sách của nó không bị cắt ở đó. Ở thứ đầu tiên và cuối cùng của trang, trang nằm ở đúng đầu và đúng cuối. Văn bản không có gì để focus được đọc qua từng bước, không bao giờ bị nhảy qua.
7. **Phím giữ dừng ở cuối.** Nó không chạy từ một rail sang menu bên cạnh, hay từ trang lên thanh phía trên. Một lần nhấn mới thì có.
8. **Thứ có focus biến mất thì thứ gần nhất nhận.** Cũng vậy khi nó bị tắt, bị ẩn hay bị dời. Không bao giờ là đầu trang, không bao giờ là không có gì.
9. **Phím tác động lên thứ có viền.** OK trên thứ đang ngoài tầm nhìn sẽ đưa nó vào tầm nhìn trước; mũi tên hay OK nhấn khi chưa gì có focus chỉ cho thấy focus ở đâu.

Chạm, chuột và con lăn không thuộc phần này: chúng cuộn và nhấn như trước, và mũi tên tiếp theo đi tiếp từ thứ đang hiện.

## Phần nào làm việc đó

| Phần | Quy tắc | Bật ở đâu |
| --- | --- | --- |
| Extension `arrows` của adapter (`@tv-ui/adapter-<name>/arrows`) | 3 đến 7, 9 | mặc định của cả hai hàm khởi động |
| `keepFocus` của `AppFrame` (`nav.Frame` cũng có) | 1, 8 | bật mặc định |
| `Dialog`, `AlertDialog`, `Sheet`, `Menu`, `Select` và mọi `Layer` có `trap` | 2 | luôn luôn |
| Extension `scrollMargin`: chừa chỗ cho thanh cố định (`NavLayout`) | 6 | mặc định của cả hai hàm khởi động |

`off: ["arrows"]` trả lại mũi tên đơn giản: mỗi `List` di chuyển theo các con của nó, và phím nó không nhận đi tới danh sách bên ngoài. App tự liệt kê extension thì thêm `arrows` sau `focusScope`:

```tsx
import { arrows } from "@tv-ui/adapter-viestack/arrows";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";

render(() => <App />, renderer, { extensions: [focusScope, arrows] });
```

## Danh sách và vị trí

- **Danh sách vẫn cuộn và vẫn nhớ.** `List`, `VirtualList`, rail và grid chạy như trước. Mũi tên chọn theo vị trí xem sẽ tới mục nào của chúng.
- **Danh sách mà app đặt `selected`** (tab, thanh menu) được vào ở mục đó: Lên từ trang sẽ tới tab của trang đang mở. Với `enter="place"` nó cũng được vào theo vị trí, như các hàng của grid.
- **Rail được vào theo vị trí**: Xuống từ thẻ thứ ba tới thẻ nằm dưới nó, không phải thẻ rail có lần trước.
- **Hàng bị mép cắt** được coi như đứng ở mép đó, và được cuộn vào tầm nhìn khi nhận focus.
- **Control chỉ dành cho con trỏ** nhận `skipFocus`: nhãn mở trường của nó, logo dẫn về trang chủ. Control không có vẻ ngoài nào cho focus (không có style `$focus`, `forwardStates` hay `onFocusChange`) cũng được đi qua, trừ khi chính thứ đang giữ focus cũng không hiện gì. Vì vậy một nút mà phím mũi tên không bao giờ tới có thể chỉ thiếu style `$focus`.
- **Phím của riêng bạn được ưu tiên.** `onKeyDown` của một `Focusable` hay `FocusScope` trả về `true` thì giữ phím đó; `FocusScope` có `trap` giữ mọi mũi tên bên trong.

Khi trang thay đổi quanh focus (có hàng mới ở trên, một nhãn dài ra ở ngôn ngữ khác), thứ có focus vẫn hiện trọn vẹn. Không gì di chuyển khi con trỏ đang được dùng.

## Bài test

`@tv-ui/app/focus-test` mở các trang của bạn trên một stage không vẽ gì và nhấn những phím một người sẽ nhấn. Nó tìm ra dialog và menu bằng cách mở chúng. Nó chỉ dành cho test: đừng bao giờ import nó trong app.

```tsx
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { focusFaults, page, testFocus } from "@tv-ui/app/focus-test";
import { App } from "../src/App";

beforeAll(() =>
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "Date",
      "performance",
    ],
  }),
);
afterAll(() => vi.useRealTimers());

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

test("every page keeps the focus rules", async () => {
  const report = await testFocus(
    {
      home: page(() => <App at="/home" />, { wait }),
      settings: page(() => <App at="/settings" />, { wait }),
    },
    {
      settings: [
        { width: 1920, height: 1080 },
        { width: 960, height: 540 },
      ],
    },
  );
  expect(focusFaults(report)).toBe("");
}, 60_000);
```

Mỗi trang được đi theo hai cách:

- **Toàn bộ đồ thị**: từ mọi control, cả bốn mũi tên và đường quay về. Nó kiểm tra quy tắc 1 và 3 đến 7.
- **Đi ngẫu nhiên** từ một seed: mũi tên, mũi tên giữ, OK và Back, xen với các `events` của bạn. Nó kiểm tra quy tắc 1, 2, 6, 8 và 9 sau mỗi bước.

Một lỗi nêu tên trang, thiết lập, quy tắc, các phím cuối và seed, để chạy lại được đúng như vậy:

```text
settings, 1920x1080, seed 7: rule 3: ArrowRight stays, with “Save” on that side (at “Name”, after …)
```

### Tùy chọn

`page(ui, options)` mở một trang với các extension mặc định của hàm khởi động. `ui` nhận thiết lập, nên đọc được ngôn ngữ hay theme từ đó.

| Tùy chọn của `page` | Kiểu | Tác dụng |
| --- | --- | --- |
| `add` | `HostAdapterExtension[]` | Các extension hàm khởi động của bạn thêm vào. |
| `off` | tên các mặc định | Các mặc định hàm khởi động của bạn bỏ đi. |
| `open` | `(stage, setting) => unknown` | Chạy khi trang đã mount: mở dialog, chờ dữ liệu. |
| `wait` | `(ms) => Promise` | Cho thời gian trôi: đồng hồ giả của trình chạy test, để một lần đi mất vài giây chứ không phải vài phút. |

| Tùy chọn của `testFocus` | Mặc định | Tác dụng |
| --- | --- | --- |
| `settings` | 1920x1080 | Các kích thước mỗi trang được mở, cùng những gì khác trang của bạn đọc (`lang`, `theme`). |
| `events` | không có | Những gì có thể xảy ra khi đang đi, theo tên: hàng đến hoặc đi, ngôn ngữ khác, trang được tạo lại. |
| `steps` | 60 | Độ dài lần đi ngẫu nhiên; 0 là không đi. |
| `seed` | 1 | Seed của lần đi đầu; mỗi lần sau thêm một. |
| `graph` | `true` | Đi hết đồ thị. |
| `most` | 120 | Số control nhiều nhất của một trang mà đồ thị bắt đầu từ đó (grid không có điểm cuối). |
| `exceptions` | không có | Các lỗi được bỏ qua, mỗi lỗi có `reason` (và `rule`, `page`, `at`). Ngoại lệ không còn cần tới cũng là một lỗi, trừ khi nó ghi `sometimes` (chỉ vài lượt đi ngẫu nhiên gặp phải). |
| `fade` | 0 | Số pixel dải mờ chiếm ở mép bị cắt của vùng cuộn: viền tránh chúng. |

### Sự kiện

Một sự kiện thay đổi thứ trang hiện ra, như dữ liệu hay một cài đặt sẽ làm. Đặt signal của bạn từ bên ngoài trang:

```tsx
const [rows, setRows] = createSignal(items);

await testFocus(
  { list: page(() => <Rows items={rows()} />, { wait }) },
  { events: { "fewer rows": () => setRows((all) => all.slice(0, 3)) } },
);
```

Sau một sự kiện, focus phải ở chỗ cũ, hoặc ở thứ gần nhất còn lại. Sự kiện mở lại trang từ đầu, khi control đầu tiên có thể xin focus, trả về `OPENED`.

### Trong một app lớn

- **Một app trong một tệp test.** App đọc kích thước cửa sổ lúc khởi động cần mỗi tệp một cửa sổ: một tệp cho TV, một tệp cho điện thoại.
- **Mỗi lần chạy ngắn, trước khi phát hành chạy dài.** Giữ `steps` nhỏ trong test thường, và đọc số lớn hơn từ biến môi trường cho một lệnh thứ hai. Trong kho mã này, `pnpm test` đi ngắn qua mọi preview và app OTT, còn `pnpm walks` đi lâu hơn, ở cả hai theme.
- **Adapter khác.** `testFocus` đọc trang qua host contract và một `FocusStage` nhỏ; stage của `page` chạy trên `@tv-ui/adapter-viestack`. Mã của mũi tên giống nhau trên cả hai adapter.

## Khi một trang phạm quy tắc

- **"stays, with … on that side"**: một `onKeyDown` của bạn giữ mũi tên. Trả về `false` cho những phím nó không dùng.
- **"left the focus … pixels away"**: trang đã tạo lại các hàng. Đặt key theo id, và lấy theme từ [`liveTheme`](/docs/languages#giao-diện-livetheme) một lần.
- **"it does not show whole"**: một box cắt mà không chừa chỗ cho viền. Chừa `ringReach(theme)` quanh nội dung, hoặc đặt control lớn hơn màn hình vào một danh sách cuộn được. Với hàng rộng hơn danh sách, hãy nới box cắt rộng thêm chừng ấy.
- **"shows nothing of it"**: mã của bạn đưa focus vào một `Focusable` không có style `$focus`.

## Với ứng dụng bạn đã có

- **Hàng và lưới được đi vào theo vị trí**, không còn dừng ở thẻ có focus lần trước. Back vẫn trả focus về đúng thẻ đó.
- **Phím mũi tên đi qua** giữa các phần của màn hình mà trước đây không danh sách nào nối lại. `onKeyDown` riêng của bạn làm việc đó có thể bỏ đi.
- **Dialog có `bodyHeight`** đưa focus lần lượt qua từng control. Trước đây cả phần thân là một điểm dừng để cuộn.
- **Vòng focus nằm sát control.** Muốn có khoảng hở như trước, đặt `focus.ringOffset: 3` trong theme.
- **`scrollMargin` có tác dụng** trên mọi danh sách đặt nó, không cần thêm extension.

## Kích thước

Mũi tên tốn khoảng 5 kB gzip trên mỗi adapter, trong app có dùng. Bài test không nằm trong app nào.
