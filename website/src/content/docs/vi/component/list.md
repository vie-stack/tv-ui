---
title: List
description: Danh sách có style với khoảng cách theo theme.
group: Component
order: 24
---

`List` có style là [List](/base/list) của base với khoảng cách `spacing.md` của theme giữa các mục, để các hàng và cột component có style thẳng hàng với phần còn lại của giao diện. Mọi thứ khác, kể cả điều hướng focus và cuộn, là của List base. `VirtualList` là [VirtualList](/base/list) của base với cùng khoảng cách theo theme.

## Import

```tsx
import { List, VirtualList } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/list/usage"></tv-preview>

```tsx
<List autofocus>
  <Button>Play</Button>
  <Button variant="secondary">Add to list</Button>
  <Button variant="ghost">Trailer</Button>
</List>;
```

Một cột cài đặt với khoảng cách tùy chỉnh:

<tv-preview name="component/list/settings"></tv-preview>

```tsx
<List orientation="vertical" gap={8} wrap>
  <Switch label="Autoplay" />
  <Switch label="Subtitles" />
</List>;
```

## Focus cố định và focus mask

Với `fixedFocus`, focus đứng yên ở một chỗ và hàng cuộn bên dưới nó, và một `FocusMask` vẽ vòng focus một lần cho cả hàng thay vì trên từng mục. Trong ví dụ trực tiếp, hàng trên là một List thường: vòng focus chạy theo các ô. Hàng dưới có `fixedFocus={1}` và một `FocusMask`: qua khỏi chỗ thứ hai, vòng focus đứng yên và chỉ các ô di chuyển; gần hai đầu hàng, nơi không cuộn thêm được nữa, vòng focus trượt.

<tv-preview name="component/list/fixedFocus"></tv-preview>

```tsx
import { FocusMask } from "@tv-ui/component/list/focus-mask";

const [place, setPlace] = createSignal<FocusPlace | null>(null);

<Box height={180}>
  <List fixedFocus={1} onFocusPlace={setPlace}>
    {tiles}
  </List>
  <FocusMask place={place()} />
</Box>;
```

- **Vòng focus đứng yên** khi chỗ của focus không đổi, nên nó không trượt hay chớp khi hàng di chuyển. Nó chỉ trượt tới chỗ mới theo `motion` của theme khi chỗ đó đổi: gần đầu hoặc cuối hàng, hoặc khi focus đi vào hàng.
- **Back** đặt nó vào chỗ ngay lập tức, cùng với hàng, không trượt.
- **Nó ôm sát mục**: vòng focus của theme (`focus.ringWidth` màu `colors.ring`) được vẽ quanh mục, không có khe hở, mép trong đè lên mép của mục 1 pixel, và góc của nó theo `radius` của mục (mặc định `radius.md`), nên các đường cong đồng tâm. Một block tự truyền bán kính của các mục của nó (các thẻ của `ContentRail`); hãy truyền `radius` khi các mục của bạn có góc khác. Với theme có `focus.ring` là `"inner"`, vòng được vẽ bên trong mục.
- Nó ẩn khi focus ở ngoài hàng và khi con trỏ đang được dùng, và không có gì phóng to.
- Vẽ các mục không có vòng focus riêng (giữ dáng hover của chúng). Đặt mask sau List, trong một box không có `direction`.
- **Dùng nó ở mọi chỗ focus cố định.** Một rail, một lưới hay một list có `fixedFocus` đều dùng mask trong mọi app: các rail của app OTT dùng nó (`focusMask={focusMask()}`, với extension `fixedFocus` của adapter thêm vào hàm khởi động). Nó vẫn là một import riêng, nên app không có focus cố định không mang theo phần nào của nó.
- Nó cần tiện ích `fixedFocus` của adapter (`@tv-ui/adapter-solidtv/fixed-focus`, `@tv-ui/adapter-viestack/fixed-focus`). Xem [Focus cố định](/base/list#focus-cố-định) để biết hàng di chuyển thế nào.
- Với `scrollPastEnd`, hàng cuộn qua khỏi mục cuối, nên mask đứng yên đến tận cuối: xem [Đến tận cuối](/base/list#đến-tận-cuối). Nó cần tiện ích `scrollPastEnd` của adapter (`@tv-ui/adapter-solidtv/scroll-past-end`, `@tv-ui/adapter-viestack/scroll-past-end`).

Một block tự vẽ List của nó nhận mask như một tính năng: `<ContentRail fixedFocus={1} focusMask={focusMask()} />` (xem [ContentRail](/blocks/rail#fixed-focus)) hoặc `<CardGrid fixedFocus focusMask={focusMask()} />` (xem [CardGrid](/blocks/grid#fixed-focus)). `focusMask(options)` nhận các props của `FocusMask` bên dưới trừ `place`, `x`, `y`, `width` và `height`.

| Prop của `FocusMask` | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `place` | `FocusPlace \| null` | bắt buộc | Thứ mà `onFocusPlace` của List đã báo. `null` ẩn mask. |
| `x`, `y` | `number` | `0` | Chỗ List nằm trong box mà mask dùng chung với nó. |
| `width`, `height` | `number` | của node có focus | Vẽ vòng focus với kích thước này thay vì của node đang focus (ảnh của một thẻ, không gồm tiêu đề). |
| `radius` | `number` | của các mục trong block, nếu không thì `radius.md` | Bán kính góc của các mục: góc ngoài của vòng là giá trị này cộng độ dày vòng. |
| `motion` | `Motion` | `motion` của theme | Cách vòng focus trượt. |


### Danh sách dọc và lưới

Một danh sách dọc giữ focus ở chỗ của nó theo cùng cách: Lên và Xuống di chuyển các hàng bên dưới vòng focus. Mask bao quanh chính node có focus, không phải cả hàng, nên trong một hàng có ảnh thu nhỏ và chữ bên cạnh, chỉ ảnh thu nhỏ nhận vòng focus. Trong ví dụ trực tiếp, ba hàng hiện ra; qua khỏi hàng đầu, vòng focus đứng yên và các hàng di chuyển; gần các hàng cuối, vòng focus trượt xuống.

<tv-preview name="component/list/fixedFocusVertical"></tv-preview>

```tsx
focusMask()({
  list: (fixed) => (
    <List orientation="vertical" x={8} y={8} gap={24} {...fixed}>
      {movies.map((movie) => (
        <Box direction="row" gap={32}>
          <Thumbnail movie={movie} />
          <Text>{movie.title}</Text>
        </Box>
      ))}
    </List>
  ),
  x: 8,
  y: 8,
  frame: { width: 1216, height: 550, clip: true },
});
```

Một lưới là một danh sách dọc gồm các hàng: đặt `fixedFocus` cho danh sách dọc. Trái và Phải trượt vòng focus giữa các cột; Lên và Xuống cuộn các hàng bên dưới nó trong khi nó giữ nguyên hàng, và nó chỉ trượt gần hàng đầu và hàng cuối, hoặc khi focus đi vào lưới. Khi trang cuộn lưới (một lưới cao bằng mọi hàng của nó) cũng vậy: vòng focus chạy cùng chuyển động của trang, nên nó đứng yên trên màn hình trong khi các hàng trôi bên dưới, và chỉ dịch đúng bằng phần vị trí trên màn hình thay đổi (các hàng đầu, cuối trang, lề bên kia sau khi đổi hướng), cùng nhịp với trang. Con lăn, cảm ứng và kéo mang nó đi cùng thẻ của nó. Một [CardGrid](/blocks/grid#fixed-focus) nhận mask như một tính năng: `<CardGrid height={840} fixedFocus focusMask={focusMask()} />`.

Khi List cắt các mục của nó trong một box riêng, hãy để `focusMask()` vẽ cả hai, như trên: `frame` của slot là box đó, còn `x` và `y` là chỗ List nằm trong nó. Box cắt là cha của List, nơi việc cuộn của nó dừng lại, và nó chỉ cắt List: mask được vẽ phía trên, trong một box rộng hơn `focus.ringWidth` ở mỗi phía. Nhờ vậy vòng focus của một mục nằm sát mép box cắt (hàng cuối, khi đã cuộn tới cuối) hiện đầy đủ, và vòng focus không bao giờ vươn ra xa hơn độ dày của nó, đè lên tiêu đề phía trên box hay hàng bên dưới. Đừng đặt chiều dài cho List theo trục của nó (ở đây là không có `height`): nó cuộn theo box đó.

## Props

Cùng các props như [List của base](/base/list) (`orientation`, `selected`, `scroll`, `fixedFocus`, `scrollPastEnd`, `onFocusPlace`, `scrollMargin`, `wrap`, `onSelectedChange` và mọi prop của Box); `VirtualList` nhận các props của VirtualList base (`each`, `displaySize`, v.v.), với `scrollMargin` là [một tuỳ chọn có tiện ích riêng](/base/list#trên-virtuallist). Điểm khác duy nhất:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `gap` | `number` | `spacing.md` (24) | Khoảng cách giữa các mục. `gap` được truyền rõ ràng sẽ thắng. |

## Focus và phím remote

- **Ngang** (mặc định): Left và Right di chuyển focus. **Dọc:** Up và Down.
- Các mục bị vô hiệu hóa sẽ bị bỏ qua.
- Phím mà danh sách không dùng được sẽ được chuyển lên phần tử cha, nên một List dọc chứa các List ngang cho cách điều hướng giống như lưới.
- Khi cuộn tới cuối, danh sách chừa sau mục cuối đúng khoảng nó chừa trước mục đầu: xem [Chỗ cuộn dừng lại](/base/list#chỗ-cuộn-dừng-lại).
- `scrollMargin` chừa khoảng trống phía trên và phía dưới mục có focus khi remote cuộn (thấy một phần hàng kế tiếp): xem [Khoảng chừa khi cuộn](/base/list#khoảng-chừa-khi-cuộn).

## Chuột và con trỏ

Giống như [List của base](/base/list#chuột-và-con-trỏ), khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** đánh dấu mục dưới con trỏ; focus và mục được chọn giữ nguyên. Click chuyển focus tới mục và chọn nó, và các phím mũi tên đi tiếp từ đó.
- **Click** hay **chạm** bấm mục đó và focus nó ở chỗ đang hiện: không danh sách nào cuộn, kể cả với mục bị danh sách che ở mép, trừ danh sách mà app đặt `selected` (chip thể loại hay bộ lọc), nơi mục vừa được chọn được đưa vào tầm nhìn. Với `fixedFocus` hàng đứng yên và mask đi tới mục đó; phím mũi tên kế tiếp đưa focus về lại chỗ cố định.
- **Nhấn và kéo** cuộn một danh sách có các mục dài quá chỗ nó hiện (một hàng chip hay tab, một rail), có hay không có [Scroll Bar](/components/scroll-bar); cú kéo không bấm gì. Xem [Kéo để cuộn](/components/scroll-bar#kéo-để-cuộn).
- **Con lăn** di chuyển danh sách đang có focus từng bước như các phím mũi tên: lăn xuống và lăn lên là Down và Up; lăn ngang hoặc vuốt trên trackpad là Right và Left. Một danh sách có [Scroll Bar](/components/scroll-bar) thì cuộn theo từng điểm ảnh dưới con lăn.
- Các mục **bị vô hiệu hóa** bỏ qua hover và click, và con lăn đi qua chúng.
- **Tắt con trỏ:** con trỏ tắt cho tới khi ứng dụng gọi [`usePointer`](/base/pointer); `usePointer({ enabled: false })` hoặc một accessor `enabled` sẽ tắt nó trên toàn ứng dụng. Không có công tắc riêng cho từng component: chỉ component bị vô hiệu hóa mới nằm ngoài tầm với của con trỏ.

## Trợ năng

Danh sách không đọc gì; mỗi mục tự đọc chính nó khi nhận focus.

## Adapter

Chạy được trên mọi adapter; điều hướng và cuộn là của adapter, như với [List của base](/base/list#adapter).

## Theme token

`spacing.md`; focus mask: `focus.ringWidth`, `focus.ring`, `colors.ring`, `radius.md`, `motion.duration`, `motion.easing` (nó không dùng `focus.ringOffset`: nó ôm sát mục).
