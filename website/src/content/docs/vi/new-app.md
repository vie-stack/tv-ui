---
title: Ứng dụng mới
description: Bắt đầu một ứng dụng với @tv-ui/app - stage, chế độ nhập, thanh cuộn, trả tiêu điểm khi Back, route cho remote, khởi động renderer và preset Vite, bật sẵn - và tắt từng mặc định bạn không cần.
group: Guide
order: 1.5
---

`@tv-ui/app` chứa những gì mọi ứng dụng dựng bằng tv-ui cần quanh các màn hình của nó: stage phủ kín cửa sổ trên TV, máy tính hay điện thoại, trình duyệt được thiết lập cho ứng dụng canvas, thanh cuộn mặc định, trả tiêu điểm khi Back, route cho remote, khởi động renderer và preset Vite. Một ứng dụng dùng tất cả chỉ với vài dòng và chỉ giữ màn hình, dữ liệu và route của riêng nó. Mọi phần đều không phụ thuộc renderer, đi qua hợp đồng adapter, trừ hai hàm khởi động, mỗi adapter một hàm. Mỗi phần là một subpath riêng, nên ứng dụng chỉ trả cho những gì nó import.

## Cài đặt

```bash
pnpm add @tv-ui/app @tv-ui/component @tv-ui/block solid-js
```

Sau đó cài adapter, như một bước riêng. Với `@tv-ui/adapter-solidtv`:

```bash
pnpm add @tv-ui/adapter-solidtv @solidtv/solid@^2.0.0-1 @solidtv/renderer
```

Với `@tv-ui/adapter-viestack`, xem [trang của adapter](/docs/adapter-viestack). Có route thì thêm `@solidjs/router` và `@solidjs/web`.

## Bắt đầu

Ngoài các màn hình, ứng dụng chỉ cần bốn tệp.

`vite.config.js`:

```js
import { defineConfig } from "vite";
import { tvApp } from "@tv-ui/app/vite";

export default defineConfig({ plugins: [tvApp({ name: "my-app" })] });
```

`index.html`:

```html
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <title>Ứng dụng của tôi</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./src/main.tsx"></script>
  </body>
</html>
```

`src/router.tsx`, mỗi màn hình một route:

```tsx
import { createRouter } from "@solidjs/router";
import { createNavigation } from "@tv-ui/app/router";
import { Home } from "./screens/Home";
import { Title } from "./screens/Title";

export const nav = createNavigation({ match: (path) => Router.match(path) });

export const Router = createRouter({
  base: nav.root,
  scrollRestoration: false,
  routes: [
    { path: "/", component: Home },
    { path: "/title/:id", component: Title, info: { parent: () => "" } },
  ],
});
```

`src/main.tsx`:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { darkTheme } from "@tv-ui/component";
import { Router, nav } from "./router";

const { render } = await startSolidTV({ theme: darkTheme });

render(() => (
  <Router>
    {(props) => <nav.Frame theme={darkTheme}>{props.children}</nav.Frame>}
  </Router>
));
```

Một màn hình mở màn hình khác bằng `nav.push(url)`; Back (nút Back của remote, Escape hoặc Backspace mà không block nào nhận, nút Back của trình duyệt, nút lùi của chuột) đóng lớp đang mở trước, rồi quay lại; ở màn hình đầu ứng dụng TV thoát. [Quay lại](/docs/back) có mọi nền tảng. Màn hình dàn theo `stage.width` và `stage.height` từ `@tv-ui/app`, không bao giờ cố định 1920x1080.

Với `@tv-ui/adapter-viestack`, hàm khởi động là `startVieStack`, và ứng dụng không có route đặt màn hình của nó trong `AppFrame`:

```tsx
import { AppFrame } from "@tv-ui/app/frame";
import { startVieStack } from "@tv-ui/app/viestack";
import { darkTheme } from "@tv-ui/component";
import { Home } from "./Home";

const { render } = await startVieStack({ theme: darkTheme });

render(() => (
  <AppFrame theme={darkTheme}>
    <Home />
  </AppFrame>
));
```

`apps/ott` (có route, đủ mọi mặc định) và `apps/viestack` (một màn hình trên `@tv-ui/adapter-viestack`) trong repository được dựng theo cách này.

## Các mặc định

Từng mặc định, việc nó làm, và cách tắt. Hai cột adapter cho biết nó chạy ở đâu.

| Mặc định | Việc nó làm | Ở đâu | Tắt | solidtv | viestack |
| --- | --- | --- | --- | --- | --- |
| Stage | 1920x1080 trở lên trên TV hoặc máy tính (cửa sổ rộng hay cao thì stage lớn theo), vừa với điện thoại trên điện thoại hoặc máy tính bảng (nửa pixel CSS cho mỗi pixel stage, tối thiểu 960x540), cao bằng phần cửa sổ hiện ra khi các thanh của trình duyệt đang hiện (`shownHeight`: chiều cao của cửa sổ, tối đa CSS `100svh`), nên không thanh nào che hàng cuối của trang, kèm giới hạn số pixel của canvas ở đó (tỉ lệ pixel của chính màn hình, tối đa 3, trong 2560x1440 pixel thiết bị); trên TV canvas tối đa 1920x1080 pixel thiết bị, dù TV báo tỉ lệ pixel nào. Đọc một lần: TV không làm gì khi đổi kích thước. | `stage` từ `@tv-ui/app` | Truyền `stage` của bạn cho hàm khởi động | có | có |
| Tải lại khi đổi kích thước | Trên máy tính, ứng dụng khởi động lại khi cửa sổ đổi kích thước, mức zoom hoặc tỉ lệ pixel của màn hình (cửa sổ chuyển sang màn hình khác), để canvas được vẽ sắc nét theo đó; trên điện thoại chỉ khi xoay máy hoặc tỉ lệ pixel đổi: các thanh của trình duyệt và bàn phím ảo không bao giờ làm tải lại (cửa sổ thấp đi được đi theo tại chỗ bằng `createViewport({ heightOnly: true })`: [Đổi kích thước trực tiếp](#đổi-kích-thước-trực-tiếp)). | `setupBrowser` | `browser: { reloadOnResize: false }` (và đi theo cửa sổ mà không tải lại: [Đổi kích thước trực tiếp](#đổi-kích-thước-trực-tiếp)) | có | có |
| Phím remote | Mũi tên, Space, Enter và Backspace không bao giờ cuộn trang hay quay lại trang trước. | `setupBrowser` | `browser: { remoteKeys: false }` | có | có |
| Chế độ nhập | `<html data-input="key">` sau một phím remote, `pointer` sau khi dùng chuột; con trỏ ẩn ở chế độ phím. Khởi đầu là `pointer` khi `startsWithPointer()` (không phải TV, có chuột, trackpad hoặc màn hình cảm ứng), ngược lại là `key`. | `setupBrowser`, CSS của preset | `browser: { inputMode: false }` (giữ con trỏ chuột hiện khi dùng mũi tên/Enter trong ứng dụng máy tính) | có | có |
| Con lăn | Con lăn và trackpad cuộn canvas, không bao giờ cuộn trang; `preventZoom: true` còn chặn zoom trang trên `Ctrl+wheel` để canvas tự zoom. | `setupBrowser` | `browser: { wheel: false }` | có | có |
| Cùng tồn tại với DOM | Để phím, con lăn và con trỏ trên các phần tử riêng của trang cho chính chúng ([DOM bên cạnh canvas](#dom-bên-cạnh-canvas)). | `setupBrowser`, `usePointer`, hàm khởi động | Tắt mặc định; bật bằng `ignoreTarget: externalTarget()` | có | có |
| Con trỏ | Chuột, remote có con trỏ và ngón tay: hover, click, con lăn. | hàm khởi động | `pointer: false` | có | có |
| Nhãn nằm giữa | Chữ hoa của mỗi dòng chữ nằm ở giữa dòng, nên nhãn nằm giữa theo chiều dọc trong nút, tag hay tab, ở mọi cỡ, trên cả hai adapter. | hàm khởi động (`solidTVRendererOptions`: `textBaselineMode: "cap"`); @js-stack/renderer tự vẽ như vậy | Tự khởi động renderer của @solidtv/solid với `textBaselineMode` khác | có | có |
| Phông chữ | Phông của theme, Geist 400 (phông của trang tài liệu, giấy phép SIL Open Font License), được tải trước khi ứng dụng vẽ; các mặt chữ 500 và 600 với `weights` ([Độ đậm](#độ-đậm)). Web font (Canvas2D: @js-stack/renderer, phương án dự phòng của WebGL) có mọi chữ Latin, kể cả tiếng Việt với mọi dấu thanh. Atlas MSDF (WebGL) có những gì các ngôn ngữ của ứng dụng vẽ ([Phông chữ](#phông-chữ)): mặc định ASCII, các dấu câu bộ kit vẽ và các dấu thanh của bàn phím tiếng Việt; Latin-1 cho ngôn ngữ khác tiếng Anh; gói tiếng Việt cho tiếng Việt. | hàm khởi động, preset | `fonts` (hoặc `fontUrl`) cho phông của bạn; `tvApp({ font: false })` | có | có |
| Theme và khung | Theme, một box cỡ stage màu nền của theme, phím Back. | `AppFrame`, `nav.Frame` | Truyền `theme`; bỏ `onBack` | có | có |
| Thanh cuộn | Mọi danh sách mà block hay màn hình cuộn đều vẽ thanh cuộn trên máy tính (kéo được bằng cách nhấn) và trên màn hình cảm ứng (hiện khi đang cuộn); TV không có. | `AppFrame` với `defaultScrollBar()` | `scrollBar={null}`; `showScrollBars={false}` ẩn chúng lúc chạy (`createScrollBarSetting()` giữ lựa chọn của người dùng) | có | có |
| Trả tiêu điểm và vị trí cuộn | Quay lại một màn hình thì khôi phục tiêu điểm cùng vị trí cuộn và mục đã nhớ của mọi danh sách trên màn hình (mọi dãy thẻ, danh sách dọc và cả trang), hiện ngay ở khung hình đầu tiên không có hoạt ảnh cuộn hay tiêu điểm, kể cả dãy thẻ cửa sổ hóa và dãy thẻ tải thêm nhiều trang. Thẻ mà một cú click hay chạm mở ra cũng được giữ: focus ở đúng chỗ nó đang hiện, hàng của nó ở chỗ cũ. | `nav.Frame` (`useFocusMemory`) | Dùng `AppFrame` với `onBack` của bạn | có | có |
| Không bao giờ mất tiêu điểm | Khi node đang có tiêu điểm mất đi (một hàng được dựng lại vì một cài đặt, một thẻ bị gỡ khỏi stage, một hộp thoại mở ra trước khi có gì nhận tiêu điểm) mà trong 250 ms (`FOCUS_GRACE`) không gì nhận tiêu điểm, hoặc một phím đến khi không gì có tiêu điểm, phần tử focus được gần nhất còn hiện ở chỗ cũ sẽ nhận: cùng hàng, rồi các phần xung quanh, cho đến phần tử đầu tiên của màn hình. Khi đó phím mũi tên hoặc OK không làm gì thêm; mọi phím khác (Back, một chữ cái, một phím tắt có Ctrl, Cmd hoặc Alt) vẫn đi tiếp tới ứng dụng. | `AppFrame`, `nav.Frame` (`keepFocus`, `@tv-ui/app/focus-keeper`) | `keepFocus={false}` | có | có |
| Route cho remote | Mỗi màn hình một mục lịch sử: Back của remote và Back của trình duyệt là một bước; Back từ deep link mở `info.parent` của route; trang 404 của host tĩnh quay về qua `?route=`. | `createNavigation` | Không import `@tv-ui/app/router` | có | có |
| Back ở mọi nơi | Back của remote (webOS 461, Tizen 10009), Escape, Backspace, Back của trình duyệt (`popstate`: nút bấm, cử chỉ trên điện thoại), nút lùi của chuột và Alt+Left hay Cmd+[ đi cùng một đường: lớp đang mở đóng trước, rồi màn hình quay lại; ở màn hình đầu ứng dụng TV hỏi (Cancel / Exit, focus ở Cancel), rồi là `platformBack` của webOS hay `exit` của Tizen ([Quay lại](/docs/back)). | `nav.Frame` (`@tv-ui/app/back`, `@tv-ui/app/exit-confirm`) | `createNavigation({ exit: false, backButtons: false })`; `confirmExit: false` thoát không hỏi | có | có |
| Liên kết | Một [`Link`](/base/link) có đường dẫn của chính ứng dụng đi tới đó như một màn hình trên ngăn xếp (`push`), nên Back quay về. | `nav.Frame` (một `LinkProvider`) | Đặt `LinkProvider` của bạn bên trong khung | có | có |
| Hiện tiêu điểm | Tiêu điểm rơi xa được cuộn vào tầm nhìn, còn click hay chạm không cuộn gì (mục nó focus đứng yên ở chỗ đang hiện) trừ trong danh sách mà app đặt `selected`, nơi mục được chọn được đưa vào tầm nhìn; danh sách chưa được vẽ thì vào chỗ ngay; lưới dài chỉ tạo các hàng gần tầm nhìn, dãy thẻ dài chỉ tạo các thẻ gần tầm nhìn; `listState` và `restoreList` giúp bộ nhớ tiêu điểm khôi phục vị trí cuộn của mọi danh sách khi nhấn Back. | extension `reveal` | `off: ["reveal"]` | có | có |
| Hover, cuộn, kéo | Kiểu hover; con lăn và thanh cuộn cuộn danh sách; nhấn kéo hoặc vuốt để kéo mọi danh sách cuộn được, có hay không có thanh cuộn (một hàng chip, một rail). | extension `hover`, `scroll`, `dragScroll` | `off: ["hover", "scroll", "dragScroll"]` | có | có |
| Mũi tên theo vị trí | Phím mũi tên đi tới thứ đang vẽ ở phía đó, phím ngược lại quay về, trang dừng ở đúng đầu và cuối của nó, văn bản dài được đọc từng bước ([Quy tắc focus](/docs/focus-rules)). | extension `arrows` | `off: ["arrows"]` | có | có |
| Lề khi cuộn | `scrollMargin` của một danh sách chừa chỗ quanh hàng có focus: dưới thanh menu cố định, hay hé hàng kế tiếp ([List](/base/list)). | extension `scrollMargin` | `off: ["scrollMargin"]` | có | có |
| Mục hiện gần nhất | Sau khi con trỏ cuộn một danh sách, phím đi vào nó, hay phím mũi tên dọc theo nó, dừng ở mục đang hiện thay vì cuộn về. | extension `nearestVisible` | `off: ["nearestVisible"]` | có | có |
| Viền tiêu điểm theo chế độ nhập | Viền tiêu điểm ẩn khi đang dùng con trỏ và hiện lại ở phím tiếp theo. Trên máy tính, điện thoại hay máy tính bảng (`startsWithPointer()`) viền ẩn ngay từ khung hình đầu, nên trang mở hoặc tải lại bằng chuột hay ngón tay không bao giờ chớp viền của tiêu điểm lúc khởi động; TV vẫn hiện viền từ đầu. | extension `focusVisible` | `off: ["focusVisible"]` | có | có |
| Cắt chữ chính xác | Văn bản bị cắt bởi `maxLines` (tiêu đề một thẻ) giữ mọi ký tự còn vừa trước `…`, không chỉ các từ trọn vẹn, được đo một lần mỗi khi thay đổi bằng font của renderer. | extension `truncate` | `off: ["truncate"]` | có | có |
| Overlay | Dialog, menu, popover và select vẽ phía trên ứng dụng (cả câu hỏi khi thoát). | extension `overlay` | `off: ["overlay"]` (ứng dụng khi đó thoát không hỏi) | có | có |
| Cảm ứng | Trên mọi thiết bị có màn hình cảm ứng: chạm là nhấn, không có hover; vuốt là cuộn và trôi; trang không bao giờ trượt hay phóng to. | extension `touch`, CSS của preset | `off: ["touch"]` | có | có |
| Tải ảnh trên điện thoại | Trên điện thoại hay máy tính bảng, mỗi khung hình đưa tối đa 512 KB ảnh lên GPU (`PHONE_UPLOAD_BYTES`), ảnh lớn hơn được cắt thành dải, mỗi khung một dải, và trên WebKit dòng chữ được vẽ trong bộ nhớ, nên lần cuộn đầu qua ảnh mới vẫn giữ khung hình. | `startVieStack` (`touchRendererOptions`) | `renderer: { uploadByteBudget, textInMemory }` | không (renderer của nó không có giới hạn tải) | có |
| Stage trong suốt | Tắt mặc định. Với `seeThrough: true`, canvas xoá về trong suốt (một WebGL context có alpha) và `seeThrough` của `AppFrame` không vẽ nền, nên một phần tử DOM phía sau canvas (một trailer ở `z-index: -1`, dưới `heroVideo()` của hero) hiện ra ở chỗ không có gì được vẽ; khi đó `html` của trang giữ màu nền của theme. Để tắt khi không có gì phát phía sau app. | `startVieStack({ seeThrough })`, `AppFrame` | bật khi truyền vào | có (canvas của nó vốn xoá về trong suốt; `seeThrough` của frame) | có |
| Trang | Không zoom hay cuộn trang, canvas nhận mọi cử chỉ, body cố định trên điện thoại, base của bản build cho `appRoot()`, và WebGL hoặc phương án Canvas2D cho `@solidtv/renderer`. | `tvApp` | `tvApp({ html: false })` | có | có |
| Router gọn | Client server-functions của router (khoảng 13 KB) được thay bằng một module rỗng: ứng dụng trên host tĩnh không có server. | `tvApp` | Tự alias `@solidjs/web/server-functions` | có | có |
| URL gốc | `APP_BASE`, nếu không thì `<BASE_PATH>/apps/<name>/preview/` trong bản build của trang docs, nếu không thì tương đối, để bản build chạy được từ bất kỳ thư mục nào (tệp cục bộ trên TV). | `tvApp` | `base` trong cấu hình Vite của bạn được ưu tiên | có | có |

Với `@tv-ui/adapter-viestack`, `startVieStack` lấy đúng các extension đó từ các subpath cùng tên của adapter (`vieStackDefaults(off)`), với cùng các tùy chọn `off`, `extensions` và `add`. Các extension khác của adapter (`image`, `clipboard`, `motion`, `right-click`, `paste-files`, `live-texture`, `live-viewport`, `desktop`, `pointer-target`) do ứng dụng tự thêm: `startVieStack({ add: [image, motion] })`, như trên `@tv-ui/adapter-solidtv`.

`off` bỏ một extension nhưng mã của nó vẫn nằm trong bundle. Để bỏ cả số byte, tự liệt kê các extension: `startSolidTV({ extensions: [focusScope, reveal] })` chỉ import những cái đó.

App có thể giữ màn hình vừa rời ở trạng thái mount và `hidden`, để hiện lại mà không phải dựng gì. Đưa cho `nav.Frame` màn hình đang hiện, để bộ nhớ tiêu điểm chỉ giữ và khôi phục màn hình đó: `<nav.Frame screen={() => current}>`. Màn hình bỏ bớt các hàng ở xa trong lúc chờ rồi dựng lại sau thì giữ vị trí cuộn của chúng bằng `keepLists(host, row)` từ `@tv-ui/app/focus-memory`: nó trả về một hàm đặt các danh sách của hàng mới về chỗ cũ.

Tiêu điểm không bao giờ phóng to: các mặc định chỉ vẽ viền tiêu điểm của theme. Ứng dụng muốn phóng to thì đặt `focus.scale` trong theme của nó.

## Phông chữ

Chữ của bộ kit là Geist 400, phông của trang tài liệu (giấy phép SIL Open Font License, tệp `Geist-LICENSE.txt` được chép vào bản build cùng phông). Preset Vite phục vụ các tệp của nó dưới `fonts/` và chép chúng vào bản build, và hàm khởi động tải chúng trước khi ứng dụng vẽ:

- `Geist-Regular.woff`, web font mà @js-stack/renderer vẽ (và @solidtv/renderer khi chuyển sang Canvas2D), 20 KB: mọi chữ Latin phông có (Latin-1, Latin mở rộng, mọi chữ cái tiếng Việt với mọi dấu thanh), dấu câu và ký hiệu tiền tệ của phông, và vòng tròn chấm cùng năm dấu thanh mà các phím dấu của bàn phím tiếng Việt hiện. Các chữ tiếng Việt chỉ thêm khoảng 2 KB.
- Một atlas MSDF cho chữ WebGL của @solidtv/renderer, vốn không vẽ ký tự nào atlas thiếu. Mỗi atlas lớn hơn atlas trước, nên hàm khởi động chỉ tải atlas mà các ngôn ngữ của ứng dụng cần:

| Atlas | Chứa | Texture và dữ liệu |
| --- | --- | --- |
| `Geist-Regular` | ASCII, các dấu câu của bộ kit, vòng tròn và dấu của các phím dấu | 94 KB, 5 KB gzip |
| `Geist-Regular-latin` | thêm Latin-1 (é ñ ü ß ¿: bàn phím Tây Ban Nha và Đức) | 178 KB, 10 KB gzip |
| `Geist-Regular-vi` | thêm mọi chữ cái tiếng Việt với mọi dấu thanh, gói tiếng Việt | 295 KB, 20 KB gzip |

`startSolidTV` chọn atlas từ `languages`, các ngôn ngữ ứng dụng hiện: ngôn ngữ lúc bắt đầu và mọi ngôn ngữ có thể chuyển sang, vì renderer chỉ tải atlas của một phông một lần. Bỏ trống thì lấy `<html lang>` của trang. Có tiếng Việt thì tải gói tiếng Việt, có ngôn ngữ khác tiếng Anh thì tải atlas Latin-1, chỉ tiếng Anh thì atlas đầu. `glyphs` chọn thẳng một atlas:

```tsx
// Ứng dụng tiếng Anh và tiếng Việt: gói tiếng Việt, ngay từ đầu.
const { render } = await startSolidTV({ languages: ["en", "vi"] });
// Như trên, bất kể ngôn ngữ.
await startSolidTV({ glyphs: "vietnamese" });
```

Preset còn tải trước các web font cho `@tv-ui/adapter-viestack` (`<link rel="preload">` trong head của trang, cả các mặt chữ của `fontWeights`), nên chúng tải song song với script và khung hình đầu, vốn chờ phông, đến sớm hơn. `tvApp({ fontPreload: false })` bỏ việc này, cho ứng dụng tải phông khác bằng `fontUrl`.

`startVieStack` không cần cả hai: web font của nó có mọi ký tự. `glyphsFor(languages)` và `atlasFile(glyphs)` từ `@tv-ui/app` cho cùng lựa chọn đó với ứng dụng tự tải phông.

### Độ đậm

Bộ kit cũng kèm các mặt chữ medium (500) và semibold (600) của Geist, mỗi mặt là một web font khoảng 20 KB và ba atlas như của mặt chữ thường (`Geist-SemiBold`, `Geist-SemiBold-latin`, `Geist-SemiBold-vi`, mỗi cái lớn hơn vài KB). Các theme của bộ kit vẽ tiêu đề ở độ đậm 600 (`typography.weight`, xem [Theme](/components/theme#độ-đậm-của-chữ)), nên ứng dụng tải mặt chữ semibold sẽ có tiêu đề dialog, sheet, trang và tiêu đề rail đậm vừa. Ứng dụng chỉ tải những mặt chữ nó yêu cầu, và bản build chỉ chứa những mặt chữ đó:

```tsx
// vite.config.js: bản build chứa Geist SemiBold cạnh mặt chữ thường.
export default tvApp({ name: "my-app", fontWeights: [600] });

// main.tsx: được tải cùng mặt chữ thường, trước khi ứng dụng vẽ.
const { render } = await startSolidTV({
  languages: ["en", "vi"],
  weights: [600],
});
// hoặc
const { render } = await startVieStack({ weights: [600] });
```

`startSolidTV` tải atlas của mỗi mặt chữ theo bộ ký tự của `languages` (gói tiếng Việt khi có tiếng Việt), `startVieStack` tải web font của nó. Không có `weights` thì ứng dụng không tải mặt chữ nào khác, và chữ ở độ đậm chưa tải sẽ vẽ chữ thường. `fontFile(weight)` và `atlasFile(glyphs, weight)` cho tên các tệp; ứng dụng dùng phông riêng thì khai báo mỗi độ đậm một mặt chữ trong `fonts`: `fonts: [{}, { url: "/fonts/My-Font-Bold", weight: 700 }]`.

Ứng dụng vẽ phông khác thì truyền phông của mình: `fonts: [{ url: "/fonts/My-Font" }]` (`My-Font.json`, `.png` và `.woff`) cho `startSolidTV`, `fontUrl` cho `startVieStack`, và tên phông trong `typography.fontFamily` của theme. Tệp cùng tên trong `public/fonts` của ứng dụng thắng tệp của bộ kit; `tvApp({ font: false })` không chép tệp nào. `scripts/fonts/build-font.py` dựng các tệp của bộ kit từ bản phát hành của phông.

Tên phông có thể kèm phông vẽ thay những chữ nó không có (chữ Kirin, chữ Hán), như trong CSS: `fontFamily: "Geist, sans-serif"`. Cả hai hàm khởi động tải phông dưới tên đầu tiên, ở mọi độ đậm của `weights`. Phông thay thế có tác dụng ở nơi trình duyệt vẽ chữ: với `startVieStack`, và trong bản Canvas2D của `@solidtv/renderer`. Không khai báo thì trình duyệt tự chọn phông, trên máy tính thường là phông có chân. Chữ WebGL của `startSolidTV` chỉ vẽ các ký tự có trong atlas, dù có phông thay thế hay không: hãy truyền một atlas có những chữ đó trong `fonts`.

## Điện thoại cầm dọc

Điện thoại cầm dọc dàn trang theo một stage rộng 960, vẽ ở bề rộng của điện thoại chia 960 pixel CSS cho mỗi pixel của stage (`stage.ratio`: 0,41 trên điện thoại rộng 390 pixel CSS), nên 24 pixel stage chỉ hiện thành 10 pixel CSS ở đó. Hai hàm của `@tv-ui/core` giữ cho màn hình như vậy dễ đọc, đều từ chính các token của theme, và không đổi gì trên TV, máy tính hay máy tính bảng:

- `sideInset(theme, width)` là khoảng một màn hình chừa ở hai bên trái phải: bước spacing rộng nhất của theme không quá một phần ba mươi bề rộng (`INSET_SHARE`). Đó là `spacing.xl` (64) trên stage rộng từ 1920, `spacing.lg` trên máy tính bảng hay điện thoại cầm ngang, và trên điện thoại cầm dọc (stage rộng dưới 1200) là `spacing.narrow`, mà `narrowTheme` đặt bằng `NARROW_INSET` (16) pixel CSS trên màn hình điện thoại (43 pixel stage trên điện thoại rộng 360, 39 ở 390, 36 ở 430), nếu không có thì `spacing.md`. Vòng focus bên ngoài của mục đang focus (`ringReach`, 7) nằm trọn trong đó. Các block đọc nó cho bề rộng và lề mặc định của mình (chữ của hero, thanh menu, padding cuối của trang, bảng tìm kiếm), nên hãy cho các hàng và lưới của bạn cùng khoảng lề đó, và một hàng cuộn tới cuối giữ đúng khoảng ấy sau mục cuối. `isNarrow(theme, width)` cho biết stage có phải là điện thoại cầm dọc không.
- `narrowTheme(theme, width, ratio)` trả về, trên stage hẹp, theme với chữ ở đúng cỡ của điện thoại tính bằng pixel CSS ở tỉ lệ `ratio` đó (`NARROW_TYPE`: `typography.sm` 14 cho chú thích, thông tin và chip, `md` 16 cho nội dung, tên thẻ, nút và menu, `lg` 20 cho tên hàng, và `display` 26 cho tên ở hero hay trang), mỗi dòng giữ chiều cao dòng của theme, và `spacing.narrow` bằng `NARROW_INSET` pixel CSS ở tỉ lệ `ratio` đó (mặc định 0,5); trên các stage khác, chính theme đó. Truyền cho nó bề rộng và tỉ lệ của stage, đọc một lần lúc khởi động:

```tsx
import { narrowTheme, sideInset } from "@tv-ui/core";
import { darkTheme } from "@tv-ui/component";
import { stage } from "@tv-ui/app";

export const theme = narrowTheme(darkTheme, stage.width, stage.ratio);
export const inset = sideInset(theme, stage.width);
```

## Đổi kích thước trực tiếp

Ứng dụng trên TV không bao giờ đổi kích thước, nên stage được đọc một lần và việc đổi cửa sổ trên máy tính sẽ tải lại trang. Ứng dụng cần giữ trạng thái, chẳng hạn một trình biên tập, có thể đi theo cửa sổ. Nó thêm extension `liveViewport` của adapter, tắt việc tải lại và gọi `createViewport()` bên trong ứng dụng:

```tsx
import { AppFrame } from "@tv-ui/app/frame";
import { startSolidTV } from "@tv-ui/app/solidtv";
import { createViewport } from "@tv-ui/app/viewport";
import { liveViewport } from "@tv-ui/adapter-solidtv/live-viewport";

const { render } = await startSolidTV({
  add: [liveViewport],
  browser: { reloadOnResize: false },
});

render(() => {
  createViewport();
  return (
    <AppFrame>
      <Home />
    </AppFrame>
  );
});
```

Khi đó kích thước cửa sổ và tỉ lệ pixel của nó (mức zoom của trang, một màn hình khác) đổi ngay kích thước canvas, renderer và stage. Khi trang bị chụm hai ngón để phóng to, canvas được vẽ lại sắc nét khi các ngón tay dừng lại: stage giữ nguyên kích thước, còn canvas giữ nhiều pixel thiết bị hơn, bằng mức phóng to nhân với tỉ lệ của màn hình, tối đa 3840x2160 pixel và 4096 mỗi cạnh (`ZOOM_MAX_PIXELS`, `ZOOM_MAX_SIDE`); khi thu về 1, canvas trả lại số pixel đó. Texture, node, vị trí cuộn và focus được giữ nguyên. Màn hình bố cục theo `useViewport()` sẽ đi theo; màn hình chỉ đọc `stage.width` lúc khởi động thì không. Trên `@tv-ui/adapter-viestack` cũng vậy, với `startVieStack` và `@tv-ui/adapter-viestack/live-viewport`.

| Tuỳ chọn | Mặc định | Tác dụng |
| --- | --- | --- |
| `desktop` | `false` | Một pixel stage bằng một pixel CSS, như `createStage({ desktop: true })`. |
| `debounce` | `0` | Số mili giây chờ sau thay đổi cuối cùng. |
| `heightOnly` | `false` | Chỉ đi theo chiều cao của cửa sổ, giữ bề rộng, tỉ lệ và tỉ lệ pixel của stage lúc khởi động: ứng dụng giữ `reloadOnResize` cho lúc xoay máy vẫn đi theo các thanh của trình duyệt tại chỗ, không tải lại. |
| `compute` | quy tắc của stage | `() => Stage`: quy tắc của riêng bạn, được gọi lúc khởi động và sau mỗi thay đổi của cửa sổ. |
| `onResize` | | Được gọi với stage mới sau mỗi thay đổi. |
| `zoom` | `true` | Vẽ canvas sắc nét khi trang được phóng to bằng hai ngón. |
| `settle` | `150` | Số mili giây một lần phóng to bằng hai ngón hoặc tỉ lệ pixel mới phải đứng yên trước khi canvas đi theo. |

Nó trả về stage dưới dạng accessor. Trên điện thoại, stage cao bằng phần cửa sổ hiện ra khi các thanh của trình duyệt đang hiện (`shownHeight`), nên các thanh hiện rồi ẩn không làm stage đổi, trừ khi cửa sổ thấp đi; trong lúc đang gõ chữ, thay đổi chỉ ở chiều cao bị bỏ qua: bàn phím ảo hiện rồi ẩn.

Chữ, viền và icon SVG được vẽ lại theo tỉ lệ mới trên cả hai adapter; ảnh được giải mã lại cho khung của nó theo tỉ lệ đó, từ cùng một tệp.

Với `@tv-ui/adapter-solidtv`, lần đổi kích thước đầu tiên dựng lại các chương trình shader của renderer một lần; sau đó mỗi lần chỉ đặt lại vài con số. Shader tự viết đọc tỉ lệ pixel lúc đăng ký sẽ giữ giá trị cũ.

## Sắc nét khi phóng to

Canvas giữ một số pixel cố định: khi trang được zoom, cửa sổ chuyển sang màn hình khác hoặc ngón tay chụm để phóng to trang, trình duyệt kéo giãn các pixel đó nếu chúng không được vẽ lại. `@tv-ui/app` vẽ lại ở những chỗ nó làm được:

- Zoom của trình duyệt, tỉ lệ hiển thị của hệ điều hành hoặc một màn hình khác: ứng dụng tải lại khi đổi kích thước sẽ khởi động lại với tỉ lệ pixel mới (`setupBrowser`), còn ứng dụng có [đổi kích thước trực tiếp](#đổi-kích-thước-trực-tiếp) đi theo ngay.
- Phóng to bằng hai ngón: các trang của ứng dụng tắt zoom trang (thẻ meta của Vite preset, extension `touch`), nên hai ngón không bao giờ kéo giãn chúng. Trang để trình duyệt zoom, như trang tài liệu có preview hay một panel riêng của trình biên tập, đi theo với `createViewport()`, được vẽ lại khi các ngón tay dừng.
- Canvas riêng của ứng dụng (một preview video, một biểu đồ) dùng cùng các phần đó từ `@tv-ui/app/pixel-ratio`:

```tsx
import {
  afterSettle,
  readPixelRatio,
  watchPixelRatio,
  zoomedPixelRatio,
} from "@tv-ui/app/pixel-ratio";

// Draw at the size shown times the device pixels per CSS pixel, within the pinch's budget.
const draw = () => {
  const { dpr, zoom } = readPixelRatio();
  preview.render(
    zoomedPixelRatio(dpr, innerWidth, innerHeight, dpr, zoom) * shownScale(),
  );
};
// A gesture of the app's own: show the last frame scaled while it moves, sharp once it settles.
const settled = afterSettle(draw, 120);
onZoomGesture(() => settled());
// Another pixel ratio or a pinch of the page: once it holds still.
const stop = watchPixelRatio(draw);
```

| Export | Tác dụng |
| --- | --- |
| `watchPixelRatio(onChange, { zoom, settle })` | Gọi `onChange({ dpr, zoom })` khi tỉ lệ pixel của màn hình hoặc mức phóng to bằng hai ngón đã đổi và đứng yên trong `settle` ms (150). Không có gì chạy khi cả hai không đổi, nên TV không vẽ lại gì. Trả về hàm dừng. |
| `readPixelRatio(zoom = true)` | `{ dpr, zoom }` hiện tại: `devicePixelRatio`, và `visualViewport.scale` của trang trên cùng (một preview trong iframe cùng trang web được phóng to cùng trang của nó). |
| `zoomedPixelRatio(base, width, height, dpr, zoom)` | Tỉ lệ pixel cho canvas `width` x `height` pixel CSS trong trang được phóng to `zoom` lần: `dpr * zoom`, trong `ZOOM_MAX_PIXELS` (3840x2160) và `ZOOM_MAX_SIDE` (4096), không bao giờ dưới `base`. |
| `afterSettle(callback, ms = 150)` | Hàm chạy `callback` khi các lần gọi nó dừng được `ms`; `.cancel()` bỏ lần đang chờ. |

TV không bao giờ trả chi phí cho nó: tỉ lệ pixel của TV không đổi, và không có gì lắng nghe nếu ứng dụng không import nó.

## TV cũ

TV đời 2018 chạy Chrome 53. Trình duyệt này hiểu `let`, destructuring, `for...of`, tham số mặc định và spread, nhưng engine của nó bỏ đi mã đã biên dịch cho các hàm dùng chúng rồi biên dịch lại, trong khi một phím đang đợi. `oldTv()` ghi các script đã build mà không dùng chúng:

```bash
pnpm add -D @babel/core @babel/preset-env
```

```ts
// vite.config.ts
import { tvApp } from "@tv-ui/app/vite";
import { oldTv } from "@tv-ui/app/old-tv";

export default defineConfig({
  plugins: [tvApp(), ...(process.env.OLD_TV ? [oldTv()] : [])],
});
```

Một hàm mà script biến mã nguồn thành chuỗi, để chạy trong một worker hay ở bất kỳ đâu không có các tên của script (`"(" + main + ")()"`, `String(f)`, `f.toString()`, một template), được giữ nguyên văn bản: nếu bị hạ cú pháp, nó sẽ gọi các helper chỉ script mới có. @js-stack/renderer giải mã ảnh trong một worker như vậy. Trình duyệt đó vẫn chạy văn bản ấy, chỉ không nhanh hơn.

Nó chỉ chạy khi build, sau bước minify, và đặt `build.target` theo `target` của nó (mặc định `"chrome53"`). Script lớn hơn, khoảng 12% trước gzip so với bản build đã nhắm tới trình duyệt đó, nên chỉ đưa bản này cho các TV cần nó. Mã của bộ kit không gọi hàm dựng sẵn nào trình duyệt đó thiếu và không viết CSS nó bỏ qua (`inset`, `dvh` không có `vh` đứng trước): chỗ nào cần, `@tv-ui/core` có bản viết thường (`microtask`, `globalScope`, `padStart`, `matchAll`), nên không ứng dụng nào phải trả cho polyfill, và CI của tv-ui kiểm tra điều đó. Các gói khác của ứng dụng thì có gọi (Solid gọi `queueMicrotask` và `globalThis`, một client fetch tạo `AbortController`): `oldTv()` đặt một script thường nhỏ lên đầu `<head>` của trang, định nghĩa từng hàm sau khi nó thiếu: `globalThis`, `queueMicrotask`, `AbortController` và `AbortSignal` (abort cũng từ chối một `fetch` nhận signal đó, vì `fetch` của trình duyệt đó bỏ qua signal), `Array.prototype.at`, `flat` và `flatMap`, `Object.fromEntries`, `values` và `entries`, `Promise.prototype.finally`, `padStart` và `padEnd`, `matchAll`. Văn bản và danh sách của nó được export (`OLD_TV_POLYFILLS`, `OLD_TV_BUILT_INS`) cho các bước kiểm tra của ứng dụng.

CSS của chính ứng dụng, trong file và trong `<style>` của trang, cũng được ghi cho trình duyệt đó: `oldTv()` đặt `build.cssTarget` theo `target` của nó, trừ khi cấu hình Vite của bạn đã đặt. Nếu không, bước minify ghi các dạng ngắn mà Chrome 53 bỏ qua: `rgba(255, 255, 255, .7)` thành `#ffffffb3`, và bốn cạnh bằng 0 thành `inset: 0`. Bản build cũng viết lại `place-items`, `margin-inline`, `oklch()`, CSS lồng nhau, `:is()` và khoảng giá trị trong media query. Nó không viết lại được mọi thứ: đừng dùng `gap` trong hộp flex, `:focus-visible`, `min()`, `max()` và `clamp()`, `@layer`, và các thuộc tính `translate`, `rotate`, `scale`, hoặc hãy viết kèm giá trị dự phòng. Thuộc tính `style` trong trang và style đặt từ script giữ nguyên như bạn viết.

Chrome 53 cũng chưa có module script (có từ Chrome 61), và một app TV đóng gói mở trang từ URL `file:`, nơi chúng đằng nào cũng không tải được. Dưới Chrome 61 (`classic`, mặc định bật ở đó) bản build là một script thường: một file không chia chunk (import động nằm trong nó; `import()` tới một địa chỉ chỉ biết khi chạy, như một thư viện có thể có cho nền tảng khác, thành một promise bị từ chối, vì trình duyệt đó không nhận cả script có `import()`), nạp bằng `<script defer>`, không module preload. `await` ở cấp cao nhất của entry (`const app = await start()`) chạy trong một hàm async sau các import; entry nào vừa có `await` đó vừa export thì build báo lỗi. Trong file như vậy `import.meta` là `{}`, Rolldown có cảnh báo: một `import.meta.url` của chính ứng dụng sẽ hỏng. Gói TV khi đó chính là bản build, cùng các file riêng của nền tảng (`appinfo.json`, `config.xml`) đặt cạnh.

Trong lưới phim của LinkFim trên Chromium 53, làm chậm 4 lần, lần giữ phím Xuống đầu tiên với một phím mỗi 100 ms đi từ 28 đến 30 trên 40 phím được nhận lên 39.

## DOM bên cạnh canvas

Ứng dụng có thể đặt các phần tử DOM của riêng nó lên trên canvas, chẳng hạn một trình soạn mã. `externalTarget()` cho ứng dụng biết sự kiện nào là của chúng:

```tsx
import { externalTarget } from "@tv-ui/base";

const { render } = await startSolidTV({ ignoreTarget: externalTarget() });
```

Không có tham số, đó là mọi phần tử trừ canvas và chính trang, cùng mọi thứ nằm trong `[data-tv-ui-ignore]`. `externalTarget(".editor")` nhận một bộ chọn CSS, và `externalTarget((target) => …)` nhận hàm kiểm tra của bạn.

Extension `desktop` của adapter thêm những gì ứng dụng như vậy cần mà TV không bao giờ dùng: con trỏ chuột được giữ trong khi kéo (`useCursor`), cửa sổ gợi ý của bộ gõ cạnh con trỏ soạn thảo, và [`FocusScope`](/base/host#overlay) có phím tắt `global` hay `onHoverWithin` ([Tooltip](/components/tooltip) với `hover`). Hãy thêm nó sau các mặc định:

```tsx
import { desktop } from "@tv-ui/adapter-solidtv/desktop";

const { render } = await startSolidTV({ add: [desktop] });
```

## Chi phí

Theo [kiểm tra kích thước](https://github.com/vie-stack/tv-ui/blob/main/scripts/size-check.mjs), đã gzip, chỉ tính mã của kit (Solid, router và renderer không tính), so với một ứng dụng có một Button có style:

| Import | Thêm |
| --- | --- |
| `@tv-ui/app` (`stage`, `setupBrowser`) | khoảng 0,6 KB |
| `@tv-ui/app/frame` (`AppFrame`, thanh cuộn) | khoảng 2,8 KB |
| `@tv-ui/app/router` (`createNavigation`, khung, bộ nhớ tiêu điểm, [Quay lại](/docs/back) trên mọi nền tảng và câu hỏi khi thoát) | khoảng 11,3 KB |
| `@tv-ui/app/solidtv` (mọi extension mặc định) và khung | khoảng 16,6 KB |
| `@tv-ui/app/viestack` (mọi extension mặc định) và khung, so với một ứng dụng có một Input có style trên `@tv-ui/adapter-viestack` | khoảng 13,5 KB |
| `@tv-ui/app/viewport` và `liveViewport` của adapter ([đổi kích thước trực tiếp](#đổi-kích-thước-trực-tiếp), tuỳ chọn) | khoảng 2,6 KB |
| Chỉ `@tv-ui/app/pixel-ratio` ([theo dõi tỉ lệ pixel và phóng to bằng hai ngón](#sắc-nét-khi-phóng-to), tuỳ chọn) | khoảng 0,3 KB |
| Extension `desktop` của adapter, kèm focus scope | khoảng 1,5 KB trên solidtv, 0,9 KB trên viestack |
| `@tv-ui/app/fps` ([bộ đếm FPS](/docs/fps) tùy chọn, kể cả biểu đồ), so với khung | khoảng 1,1 KB |

Ứng dụng không import gì từ `@tv-ui/app` thì không trả gì: các ứng dụng tối giản của kit không chứa mã của nó, và kiểm tra kích thước bắt buộc điều đó.

## Kiểm tra

Mở mọi màn hình ở 1920x1080, ở cửa sổ thấp (1280x720), trên điện thoại cầm dọc và ngang, và trên máy tính bảng: mỗi màn hình cuộn được đến cuối bằng mọi cách nhập, hoặc vừa khung. Quay lại từ một thẻ ở xa và thấy đúng thẻ đó có tiêu điểm ngay ở khung hình đầu tiên. Tải lại ở một deep link và nhấn Back cho đến màn hình đầu tiên. Mở một dialog và nhấn Back: nó đóng và màn hình giữ nguyên; làm lại với nút Back của trình duyệt và nút lùi của chuột.
