---
title: Ad Slot
description: Một quảng cáo hiển thị web ở bất kỳ chỗ nào trong bố cục màn hình, đặt trên canvas và nằm yên tại chỗ khi trang cuộn.
group: Component
order: 76
---

`AdSlot` đặt một quảng cáo hiển thị web ở chỗ bạn chọn trên màn hình: giữa hai rail, ở cuối một lưới, cạnh một tựa phim. Ô là một box có kích thước của nó như mọi box khác, nên các hàng quanh nó xếp như quanh một thẻ, và remote đi qua nó. Bản thân quảng cáo là một phần tử thật của trang web, như mạng quảng cáo yêu cầu, đặt trên canvas tại vị trí của ô và giữ ở đó ở mọi khung hình: khi trang cuộn, lướt và ease, bị cắt ở chỗ một box clip cắt ô, ẩn đi khi ô ra ngoài stage hoặc bị một dialog hay menu che, và được gỡ khỏi trang khi ô unmount. Nó được xây dựng trên [Ad Slot](/base/ad-slot) của base và thêm giao diện của theme.

Nó dùng được với các mạng quảng cáo tải một script và lấp đầy một phần tử `<ins>`, như Google AdSense, qua `insProvider`, và với bất kỳ nguồn nào khác qua một provider của riêng bạn. Không có gì của một mạng quảng cáo được viết sẵn: địa chỉ script, client id của nhà xuất bản và id của từng ô đều do ứng dụng của bạn đưa vào.

## Import

```tsx
import { AdSlot, insProvider, testAdProvider } from "@tv-ui/component/ad-slot";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";
```

Đây là một subpath tự chọn: ứng dụng không import nó thì không mang theo gì của nó. Vị trí trên canvas đến từ extension `pagePlace` của adapter (xem [Adapter](#adapter)).

## Cách dùng

Đi xuống trang bằng phím mũi tên: quảng cáo thử giữa Comedy và Action nằm yên trên ô của nó trong khi trang ease, và bị cắt ở chỗ box của trang kết thúc.

<tv-preview name="component/ad-slot/usage"></tv-preview>

```tsx
const ads = insProvider({
  script: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`,
  className: "adsbygoogle",
  queue: "adsbygoogle",
  attributes: { "data-ad-client": CLIENT },
  testAttributes: { "data-adtest": "on" },
});

<List orientation="vertical" gap={32}>
  <ContentRail title="Drama" items={drama} />
  <ContentRail title="Comedy" items={comedy} />
  <AdSlot
    provider={ads}
    width={1792}
    height={180}
    attributes={{ "data-ad-slot": SLOT }}
  />
  <ContentRail title="Action" items={action} />
</List>;
```

`CLIENT` và `SLOT` là client id của nhà xuất bản và id của đơn vị quảng cáo: đọc chúng từ biến môi trường của bản build (`import.meta.env.VITE_AD_CLIENT`), không bao giờ viết trong code. Tạo provider một lần cho ứng dụng và đưa nó cho mọi ô: script của nó được tải một lần cho cả trang, khi ô đầu tiên hiện trên stage, và mọi ô sau đó đều được lấp đầy từ cùng script ấy.

Ứng dụng bật nó bằng extension. Với `@tv-ui/app`, thêm nó vào hàm khởi động:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";

const { render } = await startSolidTV({
  add: [pagePlace],
});
```

Với `@tv-ui/adapter-viestack`, import nó từ `@tv-ui/adapter-viestack/page-place` và thêm vào `add` của `startVieStack` theo cùng cách.

### Quảng cáo được tải ở đâu

Mặc định một ô chỉ tải quảng cáo web trong trình duyệt: trên TV (nhận biết qua user agent) và trong vỏ ứng dụng (một ứng dụng desktop hoặc điện thoại Tauri, một ứng dụng Capacitor hay Cordova, một Android webview) nó không vẽ gì và không chiếm chỗ, nên các hàng khép lại quanh nó. Script quảng cáo web thường trái với quy định của mạng quảng cáo hoặc của cửa hàng ứng dụng khi chạy trong webview của ứng dụng, và trình duyệt của TV hiếm khi có chỗ hay cách nhập cho chúng. `adsAllowed()` cho biết trường hợp nào đang xảy ra; `enabled` ghi đè nó:

```tsx
<AdSlot provider={ads} width={1792} height={180} enabled={showAds()} />;
```

Quảng cáo trong một ứng dụng desktop hoặc điện thoại cần SDK quảng cáo của chính nền tảng đó, không phải ô này.

### Kích thước

Kích thước của ô tính bằng pixel stage, được đặt trước khi quảng cáo tải, nên không có gì quanh nó dịch chuyển khi quảng cáo đến. `sizes` chọn một kích thước theo chiều rộng stage: cái cuối cùng mà stage đạt `minWidth` của nó. Điện thoại cầm dọc có stage rộng khoảng 960, vẽ nửa pixel CSS cho mỗi pixel stage, nên một ô 640×100 là một banner 320×50 trên màn hình của nó.

<tv-preview name="component/ad-slot/sizes"></tv-preview>

```tsx
<AdSlot
  provider={ads}
  sizes={[
    { width: 640, height: 100 },
    { minWidth: 1280, width: 1456, height: 180 },
  ]}
  attributes={{ "data-ad-slot": SLOT }}
/>;
```

`aspect` cho chiều cao đi theo chiều rộng (`width / aspect`). Một mạng quảng cáo tự co quảng cáo theo phần tử của nó (một đơn vị responsive) sẽ lấp đầy box của ô: đưa nó `"data-ad-format": "auto"` trong `attributes`.

### Quảng cáo nhà khi không có quảng cáo

`fallback` hiện khi chưa có quảng cáo nào: trước khi tải, khi mạng không có quảng cáo cho ô, khi trình chặn quảng cáo chặn script, và khi adapter không đặt được nó. Cho nó kích thước của ô, để màn hình trông như nhau trong cả hai trường hợp. `onStatusChange` báo cho ứng dụng quảng cáo đang ở trạng thái nào.

<tv-preview name="component/ad-slot/fallback"></tv-preview>

```tsx
<AdSlot
  provider={ads}
  width={880}
  height={110}
  onStatusChange={(status) => track("ad", status)}
  fallback={<PremiumBanner width={880} height={110} />}
/>;
```

### Sự đồng ý

Khi `consent` là `false`, không script nào được tải và không quảng cáo nào được yêu cầu: ô hiện fallback. Đổi nó thành `true` khi người dùng đồng ý (banner đồng ý của bạn, hoặc callback của một nền tảng quản lý sự đồng ý), và quảng cáo được tải:

```tsx
const [consent, setConsent] = createSignal(readConsent());

<AdSlot provider={ads} width={1792} height={180} consent={consent()} />;
```

### Quảng cáo thử

`test` yêu cầu mạng trả quảng cáo thử (`testAttributes` của `insProvider`), không tính lượt hiển thị hay lượt nhấp nào. Bật nó trong bản build phát triển. `testAdProvider()` không tải script nào: nó vẽ một quảng cáo thử có sọc, bằng kích thước của ô, trong trang, nên bản build phát triển, tài liệu và ảnh chụp màn hình đều cho thấy ô ở đúng chỗ mà không cần mạng; `testAdProvider({ fills: false })` hiện fallback, như khi mạng không có quảng cáo.

```tsx
const ads = import.meta.env.DEV ? testAdProvider() : insProvider(network);
```

### Dưới một dialog

Quảng cáo là một phần tử của trang nằm trên canvas, nên canvas không vẽ đè lên nó được: khi một dialog, sheet hay menu mở đè lên ô, quảng cáo ẩn đi, và hiện lại khi lớp đó đóng. Một lớp ở chỗ khác trên stage không làm nó ẩn.

<tv-preview name="component/ad-slot/underADialog"></tv-preview>

Những gì chính ứng dụng vẽ đè lên trang không phải là một lớp overlay, nên hãy báo cho ô biết. `stageInset` là một dải của stage mà quảng cáo tránh ra (một thanh menu cố định ở trên cùng, trang cuộn bên dưới nó): phần của ô nằm dưới dải đó bị cắt đi. `covered` ẩn quảng cáo khi thứ ứng dụng vẽ đang che ô (một rail menu mở đè lên trang):

```tsx
<AdSlot
  provider={ads}
  width={1792}
  height={180}
  stageInset={{ top: topNavHeight(theme) }}
  covered={railOpen()}
/>;
```

## Props

| Prop             | Kiểu                         | Mặc định            | Mô tả                                                                                                   |
| ---------------- | ---------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------- |
| `provider`       | `AdProvider`                 |                     | Tạo phần tử quảng cáo và lấp đầy nó: `insProvider(...)`, `testAdProvider()` hoặc của riêng bạn. Đọc một lần. |
| `width`          | `number`                     | chiều rộng stage    | Chiều rộng của ô, tính bằng pixel stage.                                                                |
| `height`         | `number`                     | `width / aspect`, nếu không là 250 | Chiều cao của ô, tính bằng pixel stage.                                                |
| `aspect`         | `number`                     |                     | Tỉ lệ rộng trên cao, cho chiều cao đi theo chiều rộng.                                                  |
| `sizes`          | `AdSize[]`                   |                     | Kích thước theo chiều rộng stage (`minWidth`, `width`, `height`, `aspect`): cái cuối cùng stage đạt tới được dùng. |
| `attributes`     | `Record<string, string>`     |                     | Thuộc tính của phần tử quảng cáo của ô này, đè lên của provider: id của ô, một định dạng. Đọc một lần. |
| `test`           | `boolean`                    | `false`             | Yêu cầu mạng trả quảng cáo thử. Đọc một lần.                                                            |
| `consent`        | `boolean`                    | `true`              | Khi là `false`, không script nào được tải và không quảng cáo nào được yêu cầu.                          |
| `enabled`        | `boolean`                    | `adsAllowed()`      | Ô có tải quảng cáo web hay không; với `false` nó không vẽ gì và không chiếm chỗ. Đọc một lần.          |
| `fallback`       | `Element`                    | `caption`           | Vẽ khi chưa có quảng cáo nào hiện: một quảng cáo nhà hoặc một placeholder.                             |
| `caption`        | `string`                     | `"Advertisement"`   | Chữ của fallback mặc định.                                                                              |
| `focusable`      | `boolean`                    | `false`             | Biến ô thành một điểm dừng của remote, với vòng focus bên ngoài. Đọc một lần.                           |
| `label`          | `string`                     | `"Advertisement"`   | Được đọc khi ô nhận focus.                                                                              |
| `onPress`        | `() => void`                 |                     | OK trên một ô đang có focus.                                                                            |
| `stageInset`     | `{ top?, right?, bottom?, left? }` |                     | Các dải của stage mà quảng cáo tránh ra, tính bằng pixel stage (một thanh cố định).                     |
| `covered`        | `boolean`                    | `false`             | Ẩn quảng cáo khi thứ ứng dụng vẽ đang che ô.                                                            |
| `pageZIndex`     | `number`                     | 10                  | `z-index` CSS của phần tử quảng cáo trên canvas. Đọc một lần.                                           |
| `onStatusChange` | `(status: AdStatus) => void` |                     | Gọi khi trạng thái quảng cáo đổi (xem [Trạng thái](#trạng-thái)).                                       |

Nó cũng nhận các prop box dùng để đặt ô (`x`, `y`, `grow`, ...).

### insProvider

| Tùy chọn           | Kiểu                     | Mặc định                       | Mô tả                                                                               |
| ------------------ | ------------------------ | ------------------------------ | ----------------------------------------------------------------------------------- |
| `script`           | `string`                 |                                | Địa chỉ script của mạng, kèm client id nếu mạng yêu cầu.                            |
| `scriptAttributes` | `Record<string, string>` | `{ crossorigin: "anonymous" }` | Thuộc tính của phần tử script.                                                      |
| `className`        | `string`                 |                                | Class mà mạng dùng để tìm các ô của nó.                                              |
| `queue`            | `string`                 |                                | Hàng đợi toàn cục của trang mà mỗi ô mới đẩy `{}` vào.                              |
| `attributes`       | `Record<string, string>` |                                | Thuộc tính của phần tử của mọi ô: client id.                                        |
| `testAttributes`   | `Record<string, string>` |                                | Thuộc tính mà một ô có `test` nhận thêm.                                            |
| `statusAttribute`  | `string`                 | `"data-ad-status"`             | Thuộc tính mạng ghi khi xong; `filledValue` (`"filled"`) nghĩa là có quảng cáo.     |
| `timeout`          | `number`                 | 8000                           | Số mili giây trước khi một ô không có trả lời được coi là không được lấp đầy.       |

Một provider của riêng bạn là một object có `script` (tùy chọn), `create(request)` (phần tử, nhận `attributes`, `test` và kích thước của ô tính bằng pixel CSS) và `fill(element, done)` (lấp đầy nó, rồi gọi `done(true)` hoặc `done(false)`).

## Trạng thái

| Trạng thái    | Cái hiện ra                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------- |
| `off`         | Không gì cả: quảng cáo không tải ở đây (TV, vỏ ứng dụng, `enabled={false}`). Ô không chiếm chỗ.  |
| `waiting`     | Fallback: ô chờ `consent`, hoặc chờ hiện trên stage lần đầu.                                      |
| `loading`     | Fallback, bên dưới phần tử quảng cáo mà mạng đang lấp đầy.                                        |
| `filled`      | Quảng cáo, trên ô.                                                                                |
| `unfilled`    | Fallback: mạng không có quảng cáo.                                                                |
| `blocked`     | Fallback: script của mạng không tải được (trình chặn quảng cáo, mất mạng).                        |
| `unsupported` | Fallback: adapter không có `pagePlace`.                                                           |

Quảng cáo được yêu cầu khi ô của nó hiện trên stage lần đầu: một ô nằm sâu dưới trang sẽ tải khi trang cuộn tới đó.

## Focus và phím remote

Remote đi qua ô: phím mũi tên đi từ hàng trên xuống hàng dưới. Quảng cáo trong trang web không nhận phím nào, nên OK không có gì để làm trên nó. Với `focusable`, ô là một điểm dừng trong danh sách của nó với vòng focus bên ngoài và `onPress` khi nhấn OK (một nút "Vì sao có quảng cáo này?" hay "Nâng cấp premium" của ứng dụng).

## Chuột và con trỏ

Quảng cáo là phần tử của chính trang, nên một cú nhấp lên nó là của quảng cáo (nó mở trang của nhà quảng cáo, như trên mọi trang web) và không bao giờ tới ứng dụng. Con lăn trên một quảng cáo đi tới khung của quảng cáo, không tới trang bên dưới: hãy giữ ô hẹp hơn trang, hoặc đặt giữa các hàng, để còn chỗ cuộn bên cạnh.

## Cảm ứng

Một cú chạm lên quảng cáo là của quảng cáo. Một cú vuốt bắt đầu trên khung quảng cáo là của khung, không phải của trang: trên điện thoại hãy giữ ô thấp (một banner 320×50) để trang còn chỗ vuốt quanh nó.

## Trợ năng

Quảng cáo được trình đọc màn hình đọc như phần tử của mạng quảng cáo, từ trang. Một ô `focusable` đọc `label` của nó ("Advertisement") khi nhận focus.

## Adapter

`pagePlace` theo dõi nơi ô hiện trên trang ở mọi khung hình, cắt theo mọi box clip quanh nó và theo stage, và không báo gì khi nó bị ẩn, ra ngoài stage hoặc bị một overlay phía trên che. Đây là cùng một extension trên mọi adapter: `@tv-ui/adapter-solidtv/page-place` và `@tv-ui/adapter-viestack/page-place`. Không có nó, ô hiện fallback và không đặt gì vào trang.

## Theme token

| Token                            | Dùng cho                              |
| -------------------------------- | ------------------------------------- |
| `colors.surface`                 | Màu nền của ô dưới quảng cáo          |
| `colors.mutedForeground`         | Chú thích của fallback mặc định       |
| `radius.md`                      | Góc của ô                             |
| `typography.sm`                  | Cỡ chữ của chú thích                  |
| `focus.ringWidth`, `colors.ring` | Vòng focus ngoài của một ô `focusable` |
