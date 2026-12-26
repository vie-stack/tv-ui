---
title: Carousel
description: Banner lớn, một hàng poster hay một bộ ảnh trượt từng mục một.
group: Component
order: 66
---

`Carousel` hiển thị các mục qua một khung nhìn (viewport) và trượt chúng để mục đang chọn nằm trong khung: banner đầu màn hình chính, một hàng poster, một bộ ảnh. Trên remote nó là một điểm focus: Trái và Phải chọn mục, OK mở mục đang chọn, và focus rời đi ở hai đầu. Với con trỏ, các nút tròn, các chấm, kéo hay vuốt đều di chuyển nó. Nó được dựng trên [Carousel](/base/carousel) của base.

## Import

```tsx
import { Carousel, CarouselItem } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/carousel/usage"></tv-preview>

```tsx
const [picked, setPicked] = createSignal("Press OK to play");

<Box direction="column" gap={24} width={1120}>
  <Carousel
    count={titles.length}
    width={1120}
    height={630}
    label="Featured"
    itemLabel={(i) => titles[i].title}
    onPress={(i) => setPicked(`Playing ${titles[i].title}`)}
    autofocus
  >
    <For each={titles}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={t.wide} alt={t.title} width={1120} height={630} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
  <Caption>{picked()}</Caption>
</Box>;
```

`width` và `height` là của viewport; các chấm nằm dưới nó. Mỗi `CarouselItem` nhận `index` của mình, để hiện viền focus khi nó là mục đang chọn của một carousel có focus.

### Nhiều mục trong khung

<tv-preview name="component/carousel/multiple"></tv-preview>

```tsx
<Carousel
  count={posters.length}
  width={1600}
  height={480}
  perView={5}
  label="Continue watching"
  autofocus
>
  <For each={posters}>
    {(p, i) => (
      <CarouselItem index={i()}>
        <Image src={p.tall} width={(1600 - 4 * 24) / 5} height={480} />
      </CarouselItem>
    )}
  </For>
</Carousel>;
```

`perView` xếp vừa số mục đó, cách nhau `gap` (mặc định `spacing.md`); hoặc đặt `itemSize`. Dải mục dừng ở đầu cuối, nên viền đi qua các mục cuối mà dải không di chuyển.

### Căn giữa, thấy mục bên cạnh

<tv-preview name="component/carousel/centered"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  width={1600}
  height={450}
  itemSize={800}
  align="center"
  loop
  defaultSelected={1}
  label="Trailers"
  autofocus
>
  <For each={titles}>
    {(t, i) => (
      <CarouselItem index={i()}>
        <Image src={t.wide} width={800} height={450} />
      </CarouselItem>
    )}
  </For>
</Carousel>;
```

`align="center"` giữ mục đang chọn ở giữa, hai mục bên cạnh ló vào ở hai bên. `loop` đi tiếp từ mục cuối sang mục đầu, bằng phím, nút hay vuốt.

### Tự chạy

<tv-preview name="component/carousel/autoplay"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Carousel
    count={titles.length}
    width={960}
    height={540}
    autoplay={3000}
    loop
    label="Highlights"
    itemLabel={(i) => titles[i].title}
  >
    <For each={titles}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={t.wide} width={960} height={540} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
  <Box direction="column" gap={24} width={480}>
    <Button autofocus>Focus me, then Left</Button>
    <Caption>It moves on every 3 s, and stops while it has focus.</Caption>
  </Box>
</Box>;
```

`autoplay` chuyển mục sau mỗi số mili giây đó, quay về mục đầu sau mục cuối. Nó dừng khi carousel có focus (trừ khi `pauseOnFocus={false}`) và khi đang bị kéo. Một nút play/pause trước các chấm dừng hẳn nó.

### Dọc

<tv-preview name="component/carousel/vertical"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  width={960}
  height={540}
  orientation="vertical"
  label="News"
  itemLabel={(i) => titles[i].title}
  autofocus
>
  <For each={titles}>
    {(t, i) => (
      <CarouselItem index={i()}>
        <Image src={t.wide} width={960} height={540} />
      </CarouselItem>
    )}
  </For>
</Carousel>;
```

Lên và Xuống chọn mục; các nút chỉ lên và xuống, các chấm đứng bên cạnh viewport.

### Không có nút

<tv-preview name="component/carousel/minimal"></tv-preview>

```tsx
<List orientation="vertical" gap={40} autofocus>
  <Carousel
    count={titles.length}
    width={1120}
    height={315}
    perView={2}
    controls={false}
    pagination={false}
    label="Spotlight"
  >
    <For each={titles}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={t.wide} width={548} height={315} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
  <Button>Below the carousel</Button>
</List>;
```

`controls={false}` và `pagination={false}` chỉ để lại viewport: remote, kéo và vuốt vẫn di chuyển được nó. Trong một [List](/components/list) dọc, Xuống từ carousel đi tiếp tới hàng sau.

## Props

### Carousel

Mọi prop của [Carousel](/base/carousel#carousel) base (`count`, `selected`, `defaultSelected`, `onSelectedChange`, `orientation`, `loop`, `rubberBand`, `autoplay`, `pauseOnFocus`, `label`, `itemLabel`, `onPress`, `autofocus`), cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | Kích thước viewport. |
| `itemSize` | `number` | của viewport / `perView` | Kích thước một mục theo trục. |
| `perView` | `number` | `1` | Khi không có `itemSize`: số mục trong khung. |
| `gap` | `number` | `spacing.md` | Khoảng cách giữa các mục. |
| `align` | `"start" \| "center"` | `"start"` | Vị trí của mục đang chọn. |
| `controls` | `boolean` | `true` | Nút trước và sau trên hai đầu viewport. |
| `pagination` | `boolean` | `true` | Một chấm cho mỗi mục, và nút play/pause khi có `autoplay`. |
| `motion` | `Motion \| false` | gấp đôi `motion.duration` | Cách dải mục trượt; `false` thì nhảy luôn. |

### CarouselItem

Mọi prop của [Box](/base/host#box), cộng thêm `index` (`number`, bắt buộc): vị trí của mục, cho viền focus.

`useCarousel` cũng được export ở đây, cho các mục tự làm (xem [useCarousel](/base/carousel#usecarousel)).

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| Có focus | Mục đang chọn có viền `colors.ring`. |
| Đang chọn | Chấm của nó là một viên thuốc rộng màu `colors.primary`. |
| Ở đầu cuối | Nút trước hoặc sau mờ đi (khi không có `loop`). |
| Nút có focus | Viền; không phóng to trừ khi `focus.scale` của theme lớn hơn 1. |
| Nút dưới con trỏ | Giao diện hover của theme: nền được pha về phía `foreground`, không bao giờ là vòng. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| Trái, Phải (Lên, Xuống khi dọc) | Chọn mục trước hoặc sau; ở đầu cuối khi không có `loop`, focus rời đi. |
| Home, End | Chọn mục đầu hoặc cuối. |
| OK (Enter) | Gọi `onPress` với mục đang chọn. |

Các nút và chấm dành cho con trỏ: remote không bao giờ dừng ở chúng, và một phím mũi tên trên chúng trả focus về viewport.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), viền focus của mục đang chọn cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Di chuột lên một nút hay một chấm để đánh dấu nó rồi click. Kéo hoặc vuốt viewport: khi thả nó dừng ở mục gần nhất, và một cú hất, hoặc kéo quá một phần năm mục (nhiều nhất 50 pixel CSS), đi ít nhất một mục. Quá mục đầu hoặc mục cuối (khi không có `loop`) nó bật về; với `rubberBand` nó đi chậm dần như dây chun. Chạm một mục để chọn, chạm mục đang chọn để bấm nó. Con lăn đi qua các mục.

## Trợ năng

Carousel được đọc với tên, mục đang chọn và vị trí: `"Featured, Dune Sea, 2 of 5"`; thay đổi do người dùng được thông báo, của autoplay thì không. Các nút đọc là `"Previous"` và `"Next"`, các chấm `"Go to item 3"`, nút autoplay `"Pause"` hoặc `"Play"`. Autoplay dừng khi carousel có focus, và nút play/pause dừng hẳn nó.

## Adapter

Các mũi tên và biểu tượng play/pause là [Icon](/components/icon): chúng cần extension image của adapter, và vẽ box trống khi thiếu nó. Mọi thứ khác chạy dưới mọi adapter.

## Theme token

`colors.muted` (phía sau một mục), `ring`, `primary`, `mutedForeground`, `surface`, `surfaceForeground`; `radius.lg`, `full`; `spacing.sm`, `md`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
