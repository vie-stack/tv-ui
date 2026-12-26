---
title: Carousel
description: Các phần không style cho một hàng hay một cột mục nhìn qua một khung, mỗi lúc chọn một mục.
group: Base
order: 46
---

`Carousel` hiển thị các mục qua một khung nhìn (viewport) và trượt chúng để mục đang chọn nằm trong khung: banner lớn đầu trang, một hàng poster, một bộ ảnh. Viewport là một điểm focus duy nhất: Trái và Phải (Lên và Xuống khi dọc) chọn mục kế, OK bấm mục đó, và ở hai đầu phím được chuyển tiếp để focus có thể rời đi. Con trỏ kéo hoặc vuốt dải mục, chạm để chọn. Các phần dùng chung một lựa chọn:

- `Carousel` giữ lựa chọn và vẽ một box bao quanh các phần.
- `CarouselContent` là viewport: nó cắt dải mục và nhận focus.
- `CarouselItem` là một mục của dải.
- `CarouselPrevious`, `CarouselNext` và `CarouselPagination` là các nút cho con trỏ.

## Import

```tsx
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPagination,
  CarouselPrevious,
  useCarousel,
} from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/carousel/usage"></tv-preview>

```tsx
const button = {
  width: 64,
  height: 64,
  radius: 32,
  color: "#262626ff",
  direction: "row",
  justify: "center",
  align: "center",
  alpha: 1,
  border: { width: 0, color: "#3b82f6ff" },
  $focus: { border: { width: 4, color: "#3b82f6ff" } },
  $disabled: { alpha: 0.3 },
} as const;

<Carousel
  count={titles.length}
  label="Featured"
  itemLabel={(i) => titles[i].title}
  width={1120}
  height={720}
>
  <CarouselContent width={1120} height={630} autofocus>
    <For each={titles}>
      {(t) => (
        <CarouselItem>
          <Image src={t.wide} width={1120} height={630} />
        </CarouselItem>
      )}
    </For>
  </CarouselContent>
  <CarouselPrevious x={24} y={283} style={button}>
    <Icon icon={chevronLeft} size={36} color="#fafafaff" />
  </CarouselPrevious>
  <CarouselNext x={1032} y={283} style={button}>
    <Icon icon={chevronRight} size={36} color="#fafafaff" />
  </CarouselNext>
  <CarouselPagination
    x={484}
    y={666}
    gap={12}
    markerSize={() => ({ width: 24, height: 24 })}
  >
    {(_, selected) => (
      <Box
        width={24}
        height={24}
        radius={12}
        color={selected() ? "#fafafaff" : "#525252ff"}
      />
    )}
  </CarouselPagination>
</Carousel>;
```

Đặt `CarouselContent` đầu tiên: khi focus đi vào carousel nó tới focusable đầu tiên bên trong, và đó nên là viewport. Nút trước và sau bị tắt ở hai đầu (khi không có `loop`); bấm một chấm sẽ chọn mục của nó.

### Nhiều mục trong khung

<tv-preview name="base/carousel/multiple"></tv-preview>

```tsx
function Poster(props: { index: number; src: string }) {
  const c = useCarousel();
  const ring = () => c.focused() && c.selected() === props.index;
  return (
    <CarouselItem>
      <Image src={props.src} width={288} height={432} />
      {/* A border is drawn outside its box: inset by its width, it lines the poster's edge. */}
      <Box
        x={4}
        y={4}
        width={280}
        height={424}
        border={{ width: ring() ? 4 : 0, color: "#3b82f6ff" }}
      />
    </CarouselItem>
  );
}

<Carousel count={posters.length} label="Popular" width={1600} height={432}>
  <CarouselContent width={1600} height={432} perView={5} gap={40} autofocus>
    <For each={posters}>{(p, i) => <Poster index={i()} src={p.tall} />}</For>
  </CarouselContent>
</Carousel>;
```

`perView` xếp vừa số mục đó trong viewport (hoặc tự đặt `itemSize`). Dải mục không bao giờ trượt quá đầu cuối, nên các mục cuối được chọn mà dải không di chuyển. [`useCarousel`](#usecarousel) cho một mục biết nó có đang được chọn không và carousel có focus không, để vẽ viền cho mục đang chọn.

### Căn giữa, lặp vòng, tự chạy

<tv-preview name="base/carousel/loop"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  defaultSelected={1}
  loop
  autoplay={2500}
  label="Trailers"
  width={1600}
  height={450}
>
  <CarouselContent
    width={1600}
    height={450}
    itemSize={800}
    gap={24}
    align="center"
    autofocus
  >
    <For each={titles}>
      {(t) => (
        <CarouselItem>
          <Image src={t.wide} width={800} height={450} />
        </CarouselItem>
      )}
    </For>
  </CarouselContent>
</Carousel>;
```

`align="center"` giữ mục đang chọn ở giữa, hai mục bên cạnh ló vào. `loop` đi tiếp từ mục cuối sang mục đầu và ngược lại. `autoplay` chuyển mục sau mỗi số mili giây đó, quay về mục đầu sau mục cuối; nó dừng khi carousel có focus (`pauseOnFocus`), khi đang bị kéo, và khi `setPlaying(false)` của [`useCarousel`](#usecarousel) giữ nó lại.

### Dọc

<tv-preview name="base/carousel/vertical"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  orientation="vertical"
  label="News"
  width={800}
  height={450}
>
  <CarouselContent width={800} height={450} autofocus>
    <For each={titles}>
      {(t) => (
        <CarouselItem>
          <Image src={t.wide} width={800} height={450} />
        </CarouselItem>
      )}
    </For>
  </CarouselContent>
</Carousel>;
```

Lên và Xuống chọn mục; Trái và Phải được chuyển cho trang.

## Props

### Carousel

Mọi prop của [Box](/base/host#box), cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `count` | `number` | | Số mục. |
| `selected` | `number` | | Mục đang chọn, có kiểm soát. |
| `defaultSelected` | `number` | `0` | Mục chọn lúc đầu, không kiểm soát. Đọc một lần. |
| `onSelectedChange` | `(index: number) => void` | | Được gọi với mục người dùng, hoặc autoplay, chọn. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Trái/Phải, hoặc Lên/Xuống. |
| `loop` | `boolean` | `false` | Đi tiếp qua hai đầu. |
| `rubberBand` | `boolean` | `false` | Kéo quá mục đầu hoặc mục cuối (khi không có `loop`), dải mục đi chậm dần, như các trang của điện thoại. |
| `autoplay` | `number` | | Chuyển mục sau mỗi số mili giây này. |
| `pauseOnFocus` | `boolean` | `true` | Dừng autoplay khi carousel có focus. |
| `label` | `string` | | Tên carousel: `"Featured"`. |
| `itemLabel` | `(index: number) => string \| undefined` | | Tên một mục: tựa của nó. |
| `onPress` | `(index: number) => void` | | Được gọi khi bấm OK, hoặc chạm vào mục đang chọn. |
| `autofocus` | `boolean` | `false` | Viewport nhận focus khi mount. |

### CarouselContent

Mọi prop của [Focusable](/base/host#focusable) trừ `onPress` và `label`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | Kích thước viewport. |
| `itemSize` | `number` | của viewport | Kích thước một mục theo trục. |
| `perView` | `number` | `1` | Khi không có `itemSize`: số mục trong khung. |
| `gap` | `number` | `0` | Khoảng cách giữa các mục. |
| `align` | `"start" \| "center"` | `"start"` | Vị trí của mục đang chọn. |
| `motion` | `Motion \| false` | 300 ms | Cách dải mục trượt; `false` thì nhảy luôn. |
| `onDragChange` | `(dragging: boolean) => void` | | Nhận `true` khi một lần nhấn bắt đầu kéo dải mục và `false` khi thả ra, trước khi mục thay đổi. Không gọi khi chỉ chạm. |

### CarouselItem

Mọi prop của [Box](/base/host#box). Kích thước của nó là kích thước mục theo trục và của viewport theo chiều kia, trừ khi bạn đặt `width` hoặc `height`.

### CarouselPrevious, CarouselNext

Mọi prop của [Focusable](/base/host#focusable) trừ `onPress`. Chúng được đọc là `"Previous"` và `"Next"` trừ khi đặt `label`.

### CarouselPagination

Mọi prop của [Box](/base/host#box) trừ `children`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `(index: number, selected: () => boolean) => Element` | | Vẽ dấu của một mục. |
| `markerSize` | `(index: number, selected: boolean) => { width; height }` | | Kích thước một dấu: vùng nhận cú bấm. |
| `markerLabel` | `(index: number) => string` | `"Item 3"` | Tên một dấu. |

### useCarousel

`useCarousel()` trả về trạng thái của carousel gần nhất, cho các mục và nút tự làm:

| Thành phần | Kiểu | Mô tả |
| --- | --- | --- |
| `count()` | `number` | Số mục. |
| `selected()` | `number` | Mục đang chọn. |
| `select(index)` | `void` | Chọn một mục, như một phím. |
| `step(1 \| -1)` | `boolean` | Mục sau hoặc trước; `false` ở đầu cuối khi không có `loop`. |
| `canStep(1 \| -1)` | `boolean` | `step` có di chuyển được không. |
| `focused()` | `boolean` | Viewport có focus. |
| `itemSize()` | `{ width; height }` | Kích thước một mục. |
| `playing()` | `boolean` | Autoplay đang chạy. |
| `setPlaying(on)` | `void` | Dừng hoặc chạy tiếp autoplay. |
| `focusViewport()` | `void` | Đưa focus về viewport. |
| `orientation()`, `loop()` | | Như đặt trên carousel. |

## Trạng thái

| Phần | Trạng thái | Khi nào |
| --- | --- | --- |
| `CarouselContent` | `$focus` | Carousel có focus. |
| `CarouselPrevious`, `CarouselNext` | `$disabled` | Ở mục đầu hoặc cuối, khi không có `loop`. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| Trái, Phải (Lên, Xuống khi dọc) | Chọn mục trước hoặc sau. Ở đầu cuối khi không có `loop`, phím được chuyển tiếp, nên focus rời đi. |
| Home, End | Chọn mục đầu hoặc cuối. |
| OK (Enter) | Gọi `onPress` với mục đang chọn. |
| Phím mũi tên trên một nút hay một chấm | Trả focus về viewport. |

## Chuột và con trỏ

- **Kéo hoặc vuốt** viewport để trượt dải mục. Khi thả, nó dừng ở mục gần nhất; một cú hất, hoặc kéo quá một phần năm mục (nhiều nhất 50 pixel CSS, dù mục lớn đến đâu), đi ít nhất một mục; kéo ngắn hơn thì bật về, và một cú hất ngược về chỗ bắt đầu thì trả lại mục cũ. Quá mục đầu hoặc mục cuối (khi không có `loop`), dải mục đi theo rồi bật về; với `rubberBand` nó đi chậm dần như dây chun. Ngón tay di chuyển tới 10 pixel CSS vẫn là chạm. Con trỏ đứng yên trước khi thả thì không tính là hất.
- **Chạm** một mục để chọn nó; chạm mục đang chọn để bấm nó.
- Một cử động chủ yếu vuông góc với carousel được để lại cho trang, nên chạm vẫn cuộn được trang.
- **Nút trước, sau và các chấm** được bấm bằng một cú click.
- **Con lăn** đi qua các mục, như phím mũi tên.

## Trợ năng

Viewport được đọc với tên, mục đang chọn và vị trí của nó: `"Featured, Dune Sea, 2 of 5"`. Một thay đổi do phím, kéo hay nút được thông báo (`"Night City, 3 of 5"`); autoplay thì không, để nó không nói đè lên mọi thứ. Autoplay dừng khi carousel có focus, và `setPlaying(false)` cho người xem cách dừng hẳn nó.

## Adapter

Được dựng từ `Focusable` và các box, với timer JavaScript cho autoplay: nó chạy dưới mọi adapter.

## Theme token

Không có. [Carousel](/components/carousel) có style đọc theme.
