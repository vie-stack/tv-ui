---
title: Ad Slot
description: Một ô quảng cáo hiển thị web chưa tạo kiểu, đặt trên canvas tại vị trí của nó trong bố cục và giữ ở đó khi trang chuyển động.
group: Base
order: 56
---

`AdSlot` giữ chỗ một box trong bố cục cho một quảng cáo hiển thị web và đặt quảng cáo, một phần tử thật của trang web, lên trên canvas tại vị trí của box đó. Nó đi theo box ở mọi khung hình (cuộn, lướt và ease, transition, đổi kích thước), cắt quảng cáo theo phần box còn lại sau các box clip, ẩn nó khi box ra ngoài stage hoặc bị một dialog hay menu che, và gỡ nó khỏi trang khi ô unmount. Nó giữ hành vi và vẽ giao diện bạn đưa cho box; [Ad Slot](/components/ad-slot) có kiểu thêm giao diện của theme và một dòng chú thích.

## Import

```tsx
import { AdSlot, insProvider, testAdProvider } from "@tv-ui/base/ad-slot";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";
```

Đây là một subpath tự chọn: ứng dụng không import nó thì không mang theo gì của nó. Nó cần extension `pagePlace` của adapter (xem [Adapter](#adapter)).

## Cách dùng

Đi xuống danh sách bằng phím mũi tên: quảng cáo thử nằm yên trên ô của nó trong khi danh sách ease, bị cắt ở box của danh sách.

<tv-preview name="base/ad-slot/usage"></tv-preview>

```tsx
const ads = insProvider({
  script: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`,
  className: "adsbygoogle",
  queue: "adsbygoogle",
  attributes: { "data-ad-client": CLIENT },
});

<List orientation="vertical" gap={24}>
  <Row title="Inbox" />
  <AdSlot
    provider={ads}
    width={880}
    height={110}
    color={palette.fill}
    attributes={{ "data-ad-slot": SLOT }}
    fallback={<Text>Advertisement</Text>}
  />
  <Row title="Downloads" />
</List>;
```

Box nhận các prop mà box nào cũng nhận (`color`, `radius`, `x`, `y`); con của nó là `fallback`, hiện khi chưa có quảng cáo nào ở trên. Client id của nhà xuất bản và id của ô lấy từ biến môi trường của ứng dụng, không bao giờ viết trong code. Xem [Ad Slot](/components/ad-slot) có kiểu về kích thước, sự đồng ý, quảng cáo thử và nơi quảng cáo được tải.

## Quảng cáo được đặt thế nào

Ô hỏi adapter, qua `useHost().pagePlace(node, callback)`, box của nó hiện ở đâu trên trang. Callback nhận cả hình chữ nhật của box và phần đang hiện, tính bằng pixel CSS, ngay lập tức và lại ở mỗi khung hình nó thay đổi, và `null` khi không phần nào hiện. Ô đặt một phần tử vào `document.body`: một khung cố định rộng bằng phần đang hiện, với `overflow: hidden`, và trong đó là phần tử quảng cáo rộng bằng cả box, nên một ô bị cuộn ra khỏi danh sách một nửa thì hiện một nửa quảng cáo. Không có gì được ghi vào trang khi box đứng yên. Phần tử quảng cáo được tạo, và mạng quảng cáo được yêu cầu lấp đầy nó, ở lần đầu box hiện trên stage; script của provider được tải một lần cho cả trang (`loadAdScript`), dù có bao nhiêu ô.

Khung có `data-tv-ui-ignore`, nên một ứng dụng bỏ qua các phần tử bên ngoài (`ignoreTarget: externalTarget()`) không coi một lần nhấn lên nó là nhấn lên canvas.

## Props

| Prop             | Kiểu                         | Mặc định            | Mô tả                                                                                                   |
| ---------------- | ---------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------- |
| `provider`       | `AdProvider`                 |                     | Tạo phần tử quảng cáo và lấp đầy nó. Đọc một lần.                                                       |
| `width`          | `number`                     | chiều rộng stage    | Chiều rộng của ô, tính bằng pixel stage.                                                                |
| `height`         | `number`                     | `width / aspect`, nếu không là 250 | Chiều cao của ô, tính bằng pixel stage.                                                |
| `aspect`         | `number`                     |                     | Tỉ lệ rộng trên cao, cho chiều cao đi theo chiều rộng.                                                  |
| `sizes`          | `AdSize[]`                   |                     | Kích thước theo chiều rộng stage: cái cuối cùng mà stage đạt `minWidth` của nó sẽ được dùng.            |
| `attributes`     | `Record<string, string>`     |                     | Thuộc tính của phần tử quảng cáo, đè lên của provider. Đọc một lần.                                     |
| `test`           | `boolean`                    | `false`             | Yêu cầu mạng quảng cáo trả quảng cáo thử. Đọc một lần.                                                  |
| `consent`        | `boolean`                    | `true`              | Khi là `false`, không script nào được tải và không quảng cáo nào được yêu cầu.                          |
| `enabled`        | `boolean`                    | `adsAllowed()`      | Ô có tải quảng cáo web hay không: mặc định không bao giờ trên TV hay trong vỏ ứng dụng. Đọc một lần.   |
| `fallback`       | `Element`                    |                     | Vẽ trong box khi chưa có quảng cáo nào hiện.                                                            |
| `focusable`      | `boolean`                    | `false`             | Biến ô thành một `Focusable` mà remote dừng lại. Đọc một lần.                                           |
| `label`          | `string`                     | `"Advertisement"`   | Được đọc khi ô nhận focus.                                                                              |
| `onPress`        | `() => void`                 |                     | OK trên một ô đang có focus.                                                                            |
| `stageInset`     | `{ top?, right?, bottom?, left? }` |                     | Các dải của stage mà quảng cáo tránh ra (một thanh cố định), tính bằng pixel stage.                    |
| `covered`        | `boolean`                    | `false`             | Ẩn quảng cáo khi thứ ứng dụng vẽ đang che ô (một rail mở đè lên trang).                                 |
| `pageZIndex`     | `number`                     | 10                  | `z-index` CSS của khung quảng cáo. Đọc một lần.                                                         |
| `onStatusChange` | `(status: AdStatus) => void` |                     | Gọi khi trạng thái quảng cáo đổi: `off`, `waiting`, `loading`, `filled`, `unfilled`, `blocked`, `unsupported`. |

`adSlotSize(props, stageWidth)` cho kích thước một ô nhận; `adsAllowed()`, `isTVBrowser()` và `isAppShell()` cho biết mặc định quảng cáo được tải ở đâu.

## Focus và phím remote

Ô là một box thường: phím mũi tên đi qua nó. Với `focusable` nó là một `Focusable` có `label` và `onPress`, tạo kiểu bằng `style` bạn đưa vào.

## Chuột và con trỏ

Một cú nhấp lên quảng cáo là của quảng cáo: phần tử của trang nhận nó, và canvas không bao giờ nghe thấy. Con lăn và cú vuốt của ngón tay trên khung quảng cáo đi tới khung đó.

## Trợ năng

Một ô `focusable` đọc `label` của nó khi nhận focus. Quảng cáo được trình đọc màn hình đọc từ trang, như mạng quảng cáo đã tạo nó.

## Adapter

`pagePlace` là một thành phần tùy chọn của `HostAdapter`, được thêm bởi extension `pagePlace` của adapter: `@tv-ui/adapter-solidtv/page-place` và `@tv-ui/adapter-viestack/page-place`. Không có nó, ô hiện fallback và không đặt gì vào trang (trạng thái `unsupported`).
