---
title: Pagination
description: Các nút trang có style, bộ phân trang gọn và chấm của carousel.
group: Component
order: 53
---

`Pagination` là [Pagination của base](/base/pagination) với giao diện của theme: các nút tròn theo cỡ chữ, trang hiện tại tô `primary`. `variant="compact"` hiện Trước, `"3 / 12"` và Sau; `variant="dots"` hiện một chấm cho mỗi trang, cho một carousel hoặc các slide của banner. Page Up và Page Down (phím Channel của remote) lật trang từ bất kỳ nút nào.

## Import

```tsx
import { Pagination } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/pagination/usage"></tv-preview>

```tsx
<Pagination autofocus total={20} onPageChange={(page) => load(page)} />;
```

### Kèm kết quả

Ở dạng controlled, trang quyết định nội dung phía trên. Các nút giữ số lượng và vị trí khi trang đổi, nên hàng nút không bị nhảy, và focus ở lại trang vừa chọn.

<tv-preview name="component/pagination/results"></tv-preview>

```tsx
const [page, setPage] = createSignal(1);

<List orientation="vertical" gap={40}>
  <Row items={results.slice((page() - 1) * 4, page() * 4)} />
  <Pagination total={25} page={page()} onPageChange={setPage} />
</List>;
```

### Variant

<tv-preview name="component/pagination/variants"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Pagination total={50} defaultPage={10} siblings={2} />
  <Pagination variant="compact" total={12} defaultPage={3} firstLast />
  <Pagination variant="dots" total={5} defaultPage={2} />
</List>;
```

`siblings` hiện thêm trang quanh trang hiện tại, `boundaries` thêm trang ở mỗi đầu, và `firstLast` thêm Đầu và Cuối.

### Kích thước

<tv-preview name="component/pagination/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={32}>
  <Pagination size="sm" total={8} />
  <Pagination size="md" total={8} />
  <Pagination size="lg" total={8} />
</List>;
```

### Chấm của carousel

<tv-preview name="component/pagination/hero"></tv-preview>

```tsx
const [slide, setSlide] = createSignal(1);

<List orientation="vertical" gap={32}>
  <Hero title={titles[slide() - 1]} />
  <Pagination
    variant="dots"
    total={titles.length}
    page={slide()}
    onPageChange={setSlide}
  />
</List>;
```

Mỗi trang có một chấm, nên hãy giữ `total` nhỏ.

### Bị vô hiệu hoá

<tv-preview name="component/pagination/disabled"></tv-preview>

```tsx
<Pagination total={8} defaultPage={3} disabled />;
```

## Props

Nhận mọi prop của [Pagination của base](/base/pagination#props) trừ `buttonStyle`, `buttonTransition`, `pages`, `fontFamily`, `fontSize`, `textColor` và `currentTextColor` (`total`, `page`, `defaultPage`, `onPageChange`, `siblings`, `boundaries`, `previousNext`, `firstLast`, `disabled`, `renderPage`, `renderControl`, `renderEllipsis`, `renderStatus`, `words`, …), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `variant` | `"pages" \| "compact" \| "dots"` | `"pages"` | Các nút đánh số, dòng trạng thái giữa các nút điều khiển, hoặc một chấm mỗi trang. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ và kích thước nút. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách báo focus: `"fill"` đổi nền nút thành `colors.focus` với chữ màu `colors.focusForeground`; `"ring"` vẽ vòng `focus.ringWidth` màu `colors.ring` bên ngoài nó, sát mép (cách `focus.ringOffset` khi theme đặt). |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| trang | Số màu `colors.foreground`, không có nền. |
| trang hiện tại | Nền `colors.primary`, số màu `primaryForeground`; trong `dots`, một chấm `primary` dài. |
| `$focus` | Nền `colors.focus`, chữ `colors.focusForeground`; với `focusStyle="ring"` (và luôn luôn với dấu chấm), nền `colors.surface` (`primary` ở trang hiện tại) và vòng `focus.ringWidth` màu `colors.ring` bên ngoài nút. Không phóng to: kích thước giữ nguyên nên không có gì xung quanh dịch chuyển. Theme có `focus.scale` lớn hơn 1 sẽ làm nó to lên ([Theme](/components/theme)). |
| `$disabled` | Độ mờ 40%: Trước ở trang đầu, Sau ở trang cuối, mọi nút khi có `disabled`. |

Các nút điều khiển được vẽ bằng `<`, `>`, `|<` và `>|`, font nào cũng có; `renderControl` vẽ theo cách của bạn.

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **Trái** / **Phải** | Di chuyển giữa các nút. |
| **OK** | Đi tới trang. |
| **Page Up** / **Channel Up** | Trang trước. |
| **Page Down** / **Channel Down** | Trang sau. |
| **Home** / **End** | Trang đầu hoặc trang cuối. |

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), dáng của control có focus cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy: **hover** đánh dấu một nút, **click** chuyển focus tới nút và đi tới trang của nó, **cuộn chuột** di chuyển giữa các nút.

## Cảm ứng

**Chạm** hoạt động như click.

## Trợ năng

Các nút trang đọc `"Page 3 of 10"` và `"Page 3 of 10, current"`; các nút điều khiển đọc `"Previous page"`, `"Next page"`, `"First page"`, `"Last page"`. `words` dịch chúng.

## Adapter

Chạy trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) và theme token, và tính kích thước nút trang bằng `measureText`. Với `@tv-ui/adapter-solidtv`, nút bo tròn được vẽ qua các shader mặc định của @solidtv/solid (`registerDefaultShaders`).

## Theme token

`colors.foreground`, `mutedForeground`, `primary`, `primaryForeground`, `surface`, `ring`; `typography.fontFamily`, `sm`, `md`, `lg` (theo `size`); `spacing.xs`, `sm`; `radius.full`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
