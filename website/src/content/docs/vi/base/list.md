---
title: List
description: Điều hướng focus qua một hàng hoặc một cột các mục, kể cả danh sách ảo.
group: Base
order: 13
---

`List` di chuyển focus giữa các phần tử con của nó bằng remote: các phần tử con nằm trên một hàng theo `orientation`, và các phím mũi tên theo hướng đó di chuyển focus, kèm theo việc chọn, cuộn và quay vòng. Với danh sách dài hoặc vô tận, `VirtualList` chỉ render các mục ở gần mục đang chọn. Adapter cung cấp phần điều hướng: với `@tv-ui/adapter-solidtv`, `List` là `Row` hoặc `Column` của @solidtv/solid, và `VirtualList` là `VirtualRow` hoặc `VirtualColumn` của nó.

## Import

```tsx
import { List, VirtualList } from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/list/usage"></tv-preview>

```tsx
<List gap={24} scroll="auto" autofocus>
  <Button label="Home" width={200} height={64} />
  <Button label="Movies" width={200} height={64} />
  <Button label="Series" width={200} height={64} />
</List>

<List orientation="vertical" selected={1} wrap>
  <Button label="Profile" width={400} height={64} />
  <Button label="Settings" width={400} height={64} />
</List>
```

Một danh sách ảo trên một kho nội dung lớn:

<tv-preview name="base/list/virtual"></tv-preview>

```tsx
<VirtualList
  each={movies()}
  displaySize={6}
  bufferSize={2}
  gap={24}
  onEndReached={loadMore}
>
  {(movie) => <Button label={movie().title} width={240} height={360} />}
</VirtualList>;
```

## Props

`List` nhận mọi prop của [Box](/base/host#box) trừ `direction`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | `horizontal`: Left và Right di chuyển focus; `vertical`: Up và Down. Chỉ được đọc một lần khi tạo danh sách. |
| `selected` | `number` | `0` | Chỉ số của phần tử con được chọn đầu tiên. |
| `scroll` | `"auto" \| "edge" \| "always" \| "none"` | `"auto"` | Khi nào danh sách dịch các mục để giữ mục đang chọn trên màn hình. |
| `wrap` | `boolean` | | Đi quá mục cuối sẽ quay về mục đầu. |
| `scrollMargin` | `number \| { start?: number; end?: number; align?: "margin" \| "center" }` | | Khoảng trống danh sách chừa giữa mục có focus và hai đầu phần đang hiện của nó, khi remote dời focus: một số cho cả hai đầu, hoặc `start` (trên, hay trái) và `end` (dưới, hay phải) riêng; `align: "center"` thay vào đó đặt hàng có focus ở giữa vùng nhìn. Xem [Khoảng chừa khi cuộn](#khoảng-chừa-khi-cuộn). Bị bỏ qua khi có `fixedFocus`. |
| `springScroll` | `boolean \| number \| "soft" \| "firm"` | | Cách phím remote cuộn danh sách khi ứng dụng thêm extension `springScroll`: bằng một lò xo giữ tốc độ, nên phím giữ lướt đều trên TV chậm. `true` theo thời gian dừng của ứng dụng, một số ms hoặc `"soft"`/`"firm"` cho riêng danh sách này, `false` để giữ ease mặc định. Xem [Cuộn bằng lò xo](/docs/spring-scroll). Bị bỏ qua khi không có extension. |
| `overscroll` | `boolean` | | Con trỏ (ngón tay hay chuột kéo, trackpad) có được kéo danh sách quá mép như dây thun, để lộ khoảng trống, rồi bật về khi thả tay hay không, khi ứng dụng thêm extension `overscroll`: `false` giữ nó ở mép, `true` cho nó nảy khi `all` của extension tắt. Phím remote không bao giờ đưa nó quá mép. Xem [Kéo quá mép](/docs/overscroll). Bị bỏ qua khi không có extension. |
| `fixedFocus` | `boolean \| number` | | Giữ focus ở một chỗ cố định trong khi danh sách cuộn bên dưới: `true` ở chỗ đầu tiên, một số là chỗ của mục có chỉ số đó khi danh sách nằm ở đầu. Xem [Focus cố định](#focus-cố-định). Được ưu tiên hơn `scroll`. Chỉ đọc một lần. |
| `scrollPastEnd` | `boolean` | | Với `fixedFocus`: danh sách cuộn qua khỏi mục cuối, để focus giữ nguyên chỗ đến tận cuối và các mục cuối cũng về đúng chỗ đó. Chỉ các phím đi qua khỏi điểm cuối của chính danh sách: con lăn chuột, kéo và thanh cuộn dừng ở đó. Xem [Đến tận cuối](#đến-tận-cuối). Chỉ đọc một lần. |
| `onFocusPlace` | `(place: FocusPlace \| null) => void` | | Với `fixedFocus`: node đang có focus sẽ hiện ở đâu khi cuộn xong, trong khung của chính danh sách (`x`, `y`, `width`, `height`, và `instant` khi nó đến ngay lập tức), và `null` khi focus rời danh sách. Đó là khung của chính node có focus, dù nó nằm ở đâu trong mục của danh sách: một thẻ trong một hàng của lưới, ảnh thu nhỏ của một hàng có chữ bên cạnh. Hàm chạy bên ngoài mọi reactive owner, nên có thể set signal. Một [focus mask](#focus-cố-định) đi theo nó. |
| `autofocus` | `boolean` | | Nhận focus (cho phần tử con đang được chọn) khi được mount. |
| `onSelectedChange` | `(index: number) => void` | | Được gọi với chỉ số của phần tử con nhận focus. Hàm chạy bên ngoài mọi reactive owner, nên có thể set signal. |
| `gap` | `number` | theo adapter | Khoảng cách giữa các mục. Mặc định của @solidtv/solid là 30. |

`VirtualList` nhận cùng các props đó trừ `fixedFocus`, `scrollPastEnd` và `onFocusPlace` (`scrollIndex` của nó giữ mục được chọn ở một chỗ), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `each` | `readonly T[]` | bắt buộc | Các mục. |
| `displaySize` | `number` | bắt buộc | Số mục hiển thị cùng lúc trên màn hình. |
| `bufferSize` | `number` | | Số mục được giữ mount thêm ở mỗi bên. Với `scrollMargin`, nó còn quyết định khung hình đầu tiên tạo bao nhiêu hàng (xem bên dưới). |
| `reuse` | `boolean` | xem bên dưới | Với `scrollMargin`: mục đã rời cửa sổ có được trao mục kế tiếp thay vì tạo mới hay không: xem [Trên VirtualList](#trên-virtuallist). Đọc một lần. |
| `scrollIndex` | `number` | | Với `scroll="auto"`, vị trí mà mục đang chọn được giữ ở đó khi danh sách cuộn. |
| `scrollMargin` | `number \| { start, end, align? }` | | Khoảng chừa quanh mục có focus, như của `List`, với một tiện ích riêng: xem [Trên VirtualList](#trên-virtuallist). |
| `onEndReached` | `() => void` | | Được gọi khi mục đang chọn tới gần cuối, để tải thêm. |
| `onEndReachedThreshold` | `number` | | Gần đến mức nào, tính bằng số mục. |
| `children` | `(item: () => T, index: () => number) => Element` | bắt buộc | Render một mục. |

Với `@tv-ui/adapter-solidtv`, các props còn lại của `Row` và `Column` trong @solidtv/solid được chuyển thẳng xuống (không dùng chung được): `scroll="center"`, `plinko`, `onSelectedChanged`, `onLeft` và các hàm xử lý phím khác.

## Focus và phím remote

- **Ngang:** Left và Right chuyển focus tới phần tử con trước và sau. **Dọc:** Up và Down.
- Các phần tử con bị vô hiệu hóa (ví dụ một [Button](/base/button) có `disabled`) sẽ bị bỏ qua.
- Phím mà danh sách không dùng được (Left ở mục đầu tiên khi không có `wrap`, hoặc Up trong danh sách ngang) sẽ được chuyển lên phần tử cha, nên các danh sách lồng nhau điều hướng một cách tự nhiên.
- Giữ phím mũi tên thì focus dừng ở đầu hoặc cuối danh sách: khi phím lặp tới mục đầu hay mục cuối mà bước tiếp theo sẽ rời phần này của màn hình (sang một danh sách theo trục khác, như menu bên cạnh trang, hoặc ra ngoài một focus scope (`FocusScope`), như thanh cố định phía trên trang), focus đứng yên. Thả phím rồi bấm lại thì rời danh sách như một lần bấm. Danh sách cùng trục mà không qua danh sách nào theo trục khác thì vẫn đi tiếp: giữ Down qua hàng cuối của lưới sẽ tới hàng kế tiếp của trang. Một phím được tính là đang giữ khi `repeat` được đặt, hoặc trên TV không đặt cờ đó, khi cùng phím đến lại trong vòng 250 ms mà không có keyup, hay trong vòng 60 ms sau keyup (`keyHeld` trong `@tv-ui/base`). Cả hai adapter đều làm vậy.
- Với `@tv-ui/adapter-solidtv`, các hàm `onLeft`, `onRight`, `onUp` và `onDown` bạn truyền vào chạy trước phần điều hướng của danh sách; trả về `true` từ một hàm trong số đó để danh sách không di chuyển.

### Chỗ cuộn dừng lại

Khi cuộn tới cuối, danh sách chừa sau mục cuối đúng khoảng nó chừa trước mục đầu lúc ở đầu, nên cả hai đầu thẳng hàng với vùng an toàn của màn hình:

- **So với màn hình** (không có cha cắt nội dung), khoảng sau mục cuối bằng khoảng từ mép đầu màn hình tới chỗ danh sách nằm. Một hàng đặt cách mép trái 64 điểm ảnh sẽ dừng với thẻ cuối cách mép phải 64 điểm ảnh, trên TV 1920x1080 và trên mọi stage lớn hơn. Một danh sách sát mép màn hình dừng sát mép bên kia: thêm `padding` ở cuối để có khoảng trống sau mục cuối.
- **Trong một cha cắt nội dung** (`clip`), cha là vùng nhìn: một cột dừng ở cuối cha, với `padding` cuối của chính nó sau mục cuối. Một hàng dừng cách cuối cha đúng khoảng nó nằm cách đầu cha: một hàng tab cách mép trang cắt nội dung 16 điểm ảnh, chạy tới mép phải của trang, dừng với tab cuối cách mép đó 16 điểm ảnh.
- `padding` của chính danh sách được tính ở cả hai đầu: khoảng sau mục cuối là khoảng lề cộng `padding` cuối.

Remote, con lăn, trackpad, kéo, cú vuốt cùng đoạn trôi sau nó, và [Scroll Bar](/base/scroll-bar) đều dừng ở điểm cuối này, không bao giờ xa hơn. Với `@tv-ui/adapter-solidtv`, điểm cuối được đặt khi danh sách được dàn trang và mỗi lần chọn mục (`endOffset` của Row hoặc Column), không tốn thêm việc gì mỗi khung hình.

Một hàng được con trỏ cuộn tới cuối (con lăn, trackpad, kéo, cú vuốt cùng đoạn trôi, thanh cuộn) còn chừa sau mục cuối ít nhất đúng khoảng nó chừa trước mục đầu: `padding` của hàng được tính ở cả hai bên. Một hàng được trang cho khoảng lề, cách 64 điểm ảnh từ mép đầu màn hình hoặc từ hộp cắt nội dung mà trang cuộn bên trong, hay bằng `padding` đầu của chính nó trên một hàng rộng bằng màn hình, sẽ dừng với mục cuối cách điểm cuối 64 điểm ảnh, không bao giờ sát vào. Hàng vừa đủ chỗ thì không cuộn. Remote dừng một hàng ở cùng điểm cuối đó, và một cú click hay chạm vào tab bị hàng che mất một phần, trong hàng mà app đặt `selected`, cũng vậy: với `scroll="edge"`, tab được chọn nằm cách mép đúng khoảng hàng bắt đầu, ở cả hai đầu, không bao giờ sát mép.

### Focus đến từ nơi khác

Các phím mũi tên cuộn danh sách khi chúng dời focus trong đó. Focus cũng có thể đến mà không qua chúng: một phím đi vào danh sách mà chuột đã cuộn ngang sẽ rơi vào mục danh sách đó còn nhớ, một phím mũi tên từ mục có focus mà chuột đã cuộn khỏi tầm nhìn sẽ đi tới mục kế bên, focus được trả lại cho một hàng ở xa trong trang (khi quay lại một màn hình, một lệnh `useFocus`), một hàng mà lưới dài tạo ra khi focus tới. Mục có focus không bao giờ bị khuất: sau mỗi lần focus đổi, mọi danh sách bao quanh nó mà để nó khuất toàn bộ hay một phần sẽ cuộn tới đúng chỗ các phím mũi tên lẽ ra để nó, và chọn nó, nên phím mũi tên kế tiếp đi tiếp từ đó. Danh sách có `scroll` giữ mục có focus ở đầu (`auto`, `always`) đưa nó về đầu, `center` đặt nó vào giữa, còn `edge` cuộn ít nhất có thể. Click hay chạm thì khác: nó không cuộn danh sách nào. Mục nó focus đứng yên ở chỗ đang hiện, kể cả khi danh sách che mất một phần ở mép (xem [Chuột và con trỏ](#chuột-và-con-trỏ)); phím mũi tên kế tiếp đi tiếp từ mục đó như remote vẫn làm. Ngoại lệ duy nhất là danh sách mà app đặt `selected`, như một hàng chip thể loại hay bộ lọc: ở đó cú nhấn là chọn, nên mục được chọn được đưa vào tầm nhìn. Danh sách chưa được vẽ lần nào thì vào chỗ ngay: một hàng được tạo ra với mục đã chọn đang có focus (trang mở hay tải lại đúng ở mục đó) hiện mục ấy ngay ở khung hình đầu tiên, không có hoạt ảnh cuộn.

Với `@tv-ui/adapter-solidtv`, đây là extension `reveal`, chạy một lần mỗi khi focus đổi, không bao giờ chạy mỗi khung hình: `createRendererWith([reveal])`, từ `@tv-ui/adapter-solidtv/reveal`. Extension `scroll` cũng áp dụng nó, nên ứng dụng có chuột đã có sẵn; ứng dụng chỉ cho TV thêm nó khi trả focus về các mục ở xa hoặc hiển thị một [Card Grid](/blocks/grid) dài. Không có nó, focus đến mà không qua phím mũi tên có thể nằm ngoài vùng nhìn thấy. Sau khi con trỏ đã cuộn một danh sách, ứng dụng có thể chọn để một phím đi vào nó rơi vào thứ đang hiện: xem [Remote đi tiếp từ đâu sau con trỏ](/components/scroll-bar#remote-đi-tiếp-từ-đâu-sau-con-trỏ).

### Khoảng chừa khi cuộn

Mặc định một trang chỉ cuộn vừa đủ để hiện hàng có focus, nên hàng đó dừng ngay ở mép màn hình và không thấy gì bên dưới nó. `scrollMargin` chừa một khoảng quanh mục có focus, để mắt thấy được thứ tiếp theo:

- **Đi xuống** (hay sang phải), danh sách cuộn ít nhất có thể để mục có focus kết thúc cách cuối vùng nhìn `end` pixel: luôn thấy một phần hàng kế tiếp.
- **Đi lên** (hay sang trái), nó cuộn ít nhất có thể để mục có focus bắt đầu cách đầu vùng nhìn `start` pixel: chỗ cho tiêu đề của một hàng, hay một header vẽ đè lên trang.
- **Chồng lên `scroll`**: với `edge` danh sách chỉ dời theo các khoảng chừa; với `auto` hay `always` mục có focus nằm cách đầu vùng nhìn `start`. Gần hai đầu danh sách thì hai đầu thắng: mục đầu tiên ở chỗ danh sách bắt đầu, mục cuối ở chỗ nó kết thúc.
- **Focus đến từ nơi khác** (một `useFocus`, focus trả lại khi Back, một hàng lưới tạo ra) cũng giữ khoảng chừa, ngay lập tức khi Back. Sau khi con trỏ đã cuộn trang, phím mũi tên kế tiếp rơi vào hàng hiện đầy đủ giữa hai khoảng chừa, nên trang không dời (với extension `nearestVisible`).
- **Con lăn chuột, kéo và Scroll Bar** cuộn theo pixel như mọi khi, còn click hay chạm không dời danh sách nào, như khi không có khoảng chừa.
- **Mỗi phím một lần cuộn mượt**: khoảng chừa là một phần của lần cuộn theo phím, nên danh sách lướt mượt suốt quãng từ chỗ nó đang ở, và một phím giữ không bao giờ đẩy nó vọt lên trước focus. Một hàng đổi kích thước giữa chừng làm danh sách đi tiếp từ chỗ nó đang hiện.
- **Một mục dài hơn khoảng giữa hai khoảng chừa** (một mục có nhiều hàng thẻ) được giữ theo node có focus: chính thẻ có focus giữ khoảng chừa.

Vùng nhìn là phần danh sách đang hiện: từ chỗ danh sách nằm yên tới cuối parent có clip của nó, nếu không thì tới cuối stage. Một số đặt cả hai đầu; `{ start, end }` đặt riêng từng đầu. Danh sách có `fixedFocus` giữ chỗ cố định của nó và bỏ qua các khoảng chừa.

#### Hàng có focus ở giữa

Với `align: "center"` (`scrollMargin={{ start: 96, end: 160, align: "center" }}`) mỗi phím đặt hàng có focus vào giữa vùng nhìn, thay vì dời danh sách ít nhất có thể:

- **Hàng là hàng trong cùng theo trục của danh sách**: một rail, hoặc một hàng của lưới khi focus nằm trong lưới. Các hàng cao khác nhau thì mỗi hàng đặt chính giữa của nó vào giữa vùng nhìn, nên mỗi bước bằng nửa mỗi hàng cộng khoảng cách giữa chúng.
- **Trái và Phải trong một hàng** không làm trang di chuyển, và quay lại (Xuống, Lên, Xuống) dời trang đúng một hàng mỗi chiều.
- **Hàng đầu tiên vừa trong vùng nhìn** (một billboard ở đầu trang, với các nút và ảnh thu nhỏ) được canh giữa nguyên hàng: các hàng bên trong nó không bao giờ cuộn trang, trang đứng yên ở đầu khi focus di chuyển trong nó.
- **Ở đầu** danh sách không cuộn lên trước hàng đầu tiên. **Ở cuối** nó không cuộn xa hơn chỗ các khoảng chừa đặt hàng cuối, nên hàng cuối giữ khoảng mà `end` yêu cầu (hoặc chính cuối danh sách, nếu tới trước), như khi không có `align`.
- **Một lưới trong danh sách có mọi hàng vừa trong khung của nó** (vài hàng của một `CardGrid`) không tự cuộn: danh sách căn giữa các hàng của nó. Khi lưới dàn lại sau phím (hàng được tạo hay cao lên), hàng lại về giữa.
- **Một danh sách cuộn trong khung cắt** (hiện 4 trong 10 hàng) tự cuộn: trang đặt chỗ hiện hàng có focus vào giữa rồi đứng yên trong lúc danh sách cuộn dưới focus. Khi danh sách đã tới cuối và focus di chuyển dọc khung, trang đi tiếp từng hàng. Không có `align`, trang đưa cả khung vào giữa các khoảng chừa đúng một lần.
- **Với [Cuộn bằng lò xo](/docs/spring-scroll)** danh sách lướt tới mỗi vị trí giữa trên lò xo, và giữ phím thì trang vẫn theo kịp focus như khi không có `align`.

<tv-preview name="base/list/scrollMargin"></tv-preview>

```tsx
import { scrollMargin } from "@tv-ui/adapter-solidtv/scroll-margin";

const { render } = createRendererWith([scrollMargin]);

<List
  orientation="vertical"
  scroll="edge"
  scrollMargin={{ start: 136, end: 136 }}
>
  {rows}
</List>;
```

Đây là một tiện ích tự chọn riêng, `scrollMargin`, từ `@tv-ui/adapter-solidtv/scroll-margin` và `@tv-ui/adapter-viestack/scroll-margin` (nó áp dụng cả `reveal`). Ứng dụng không import nó thì không mang theo chút mã nào của nó. Không có nó, `scrollMargin` bị bỏ qua và danh sách cuộn theo `scroll`. Một trang dựng bằng block nhận nó qua prop: [NavLayout](/blocks/nav-layout) và [TitleDetail](/blocks/title-detail) chuyển `scrollMargin` cho trang của chúng, và một [CardGrid](/blocks/grid) có `height` chuyển cho các hàng của nó.

#### Trên VirtualList

`VirtualList` cũng nhận `scrollMargin`, như một tuỳ chọn: một số, `{ start, end }`, hoặc kèm `align: "center"`. Mỗi mục nằm yên đúng chỗ mà một `List` tương tự sẽ đặt nó, kể cả mục đầu và mục cuối, và chỉ các mục gần vùng nhìn được tạo. Có thể lồng các danh sách: một danh sách dọc gồm các hàng, mỗi hàng là một danh sách ngang gồm các thẻ.

<tv-preview name="base/list/virtualScrollMargin"></tv-preview>

```tsx
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { virtualScrollMargin } from "@tv-ui/adapter-viestack/virtual-scroll-margin";

render(app, renderer, {
  extensions: [focusScope, scroll, virtualScrollMargin],
});

<Box width={1760} height={900} clip>
  <VirtualList
    orientation="vertical"
    each={shelves()}
    displaySize={3}
    gap={32}
    scrollMargin={{ start: 64, end: 900 - 64 - 260 }}
  >
    {(shelf) => (
      <Box direction="column" gap={12} height={260} width={1760}>
        <Text>{shelf().title}</Text>
        <VirtualList
          each={shelf().cards}
          displaySize={7}
          gap={24}
          height={212}
          scrollMargin={{ start: 0, end: 1760 - 240 }}
        >
          {(card) => <Item label={card()} width={240} height={212} />}
        </VirtualList>
      </Box>
    )}
  </VirtualList>
</Box>;
```

- **Một chỗ cho focus**: với `start` bằng P và `end` bằng chiều dài vùng nhìn trừ P và trừ chiều dài mục, như ở trên, mỗi hàng và mỗi thẻ có focus đều nằm ở P, theo cả hai chiều. Ở hai đầu danh sách, chính hai đầu thắng, như trên `List`: mục đầu nằm ở chỗ danh sách bắt đầu, nên `padding` bằng P sẽ đặt nó ở P luôn, còn các mục cuối dời dần về phía cuối.
- **`scroll` hoạt động như trên `List`**: với mặc định `auto`, mỗi phím đặt mục có focus cách đầu vùng nhìn một khoảng `start`. Muốn danh sách chỉ dời khi focus tới gần một đầu (giữ `start` khi đi lên, `end` khi đi xuống), đặt `scroll="edge"`.
- **Mục nào cũng được tính**: danh sách giữ một khung trống cho mỗi mục, dài bằng mục đó, nên phạm vi cuộn, `listState` và `restoreList` tính cả danh sách, như của `List`. Các mục có thể dài khác nhau, các hàng có thể có số thẻ khác nhau. Mục chưa từng được tạo được tính dài bằng mục đầu tiên đã tạo, cho tới khi nó được tạo. Khi có hai độ dài khác nhau, danh sách đo các mục còn lại lúc remote nghỉ (trừ khi các mục được tạo mới, xem bên dưới), nên con lăn chuột dừng đúng chỗ như ở `List`.
- **Những gì được tạo**: các mục đang hiện, thêm `bufferSize` mục ở mỗi bên (mặc định 2), và mục có focus cùng hai mục kế bên. Khung hình đầu tiên tạo các mục đang hiện và, với một trang gồm các hàng, cả những hàng kế tiếp cho đủ 12 hàng (hoặc `displaySize` cộng `bufferSize`, nếu lớn hơn), để phím được giữ ngay lúc đó đã có sẵn chúng. Sau đó trang tạo các hàng còn lại, mỗi lần vài thẻ xen giữa các khung hình, để không khung hình hay phím nào phải chờ lâu, và giữ sẵn tối đa 48 hàng: trên trang ngắn như vậy, giữ phím sau đó chỉ cuộn, như trong `List`. Khi remote nghỉ, mỗi hàng được giữ sẵn có thêm tối đa 32 thẻ, nên giữ phím dọc theo hàng cũng chỉ cuộn. Phím được ưu tiên, dọc theo hàng cũng như xuống trang: khi phím còn đến, danh sách chỉ tạo những gì phím kế tiếp cần, phần còn lại được tạo khi remote nghỉ. Những gì đang hiện luôn đầy đủ: chỉ phần ngoài màn hình mới được tạo dần. `displaySize` chỉ là phỏng đoán cho khung hình đầu tiên.
- **Phím đang giữ chờ hàng kế tiếp**: khi giữ Up hoặc Down, focus chỉ sang một hàng khi các thẻ mà hàng đó sẽ hiện đã có đủ. Trước lúc đó các lần lặp của phím bị bỏ qua, còn hàng được tạo xen giữa các khung hình, nên trang vẫn tiếp tục vẽ thay vì đứng lại trong lúc nhiều hàng được tạo cùng lúc. Vì vậy trên TV chậm, phím đang giữ đi xuống trang chậm hơn khi trang còn đang tạo hàng, và có thể dừng trước vài hàng so với `List`. Phím bấm rồi thả luôn được nhận (từ lần bấm thứ năm cách lần trước dưới 150 ms thì được tính là đang giữ: một số remote thả phím trước mỗi lần lặp). Việc này không cần thêm extension nào.
- **Lúc mở hay những phím đầu tiên**: giữ phím ngay từ lúc một trang dài vừa mở sẽ sớm đi tới những hàng mà khung hình đầu tiên chưa tạo, và phải chờ từng hàng được tạo; `List` không gặp việc này, vì nó đã tạo mọi hàng trước khi hiện. `bufferSize` của trang là chỗ để chọn: giá trị lớn hơn tạo nhiều hàng hơn trong khung hình đầu tiên, nên trang mở chậm hơn và những phím đầu tiên có sẵn nhiều hàng hơn. Bấm từng phím một, hoặc bấm khi trang đã nghỉ, thì không cần tới nó.
- **Danh sách ngắn được tạo trọn**: một trang có tối đa 12 hàng (hoặc `displaySize` cộng `bufferSize`, nếu lớn hơn), và một hàng có tối đa ba lần `displaySize` thẻ (trong trang có tối đa 48 hàng), tạo mọi mục cùng lúc như `List`, và mở nhanh gần bằng `List`. Khi dài hơn, danh sách chuyển sang chỉ tạo những gì gần khung nhìn, và giữ nguyên các mục đã có cùng focus.
- **Các mục được dùng lại**: trên TV chậm, tạo một hàng thẻ mất nhiều thời gian hơn khoảng nghỉ giữa hai lần lặp của một phím đang giữ. Vì vậy trên trang có nhiều hàng hơn, hàng đã rời cửa sổ được trao hàng vừa đi vào, và các thẻ của nó nhận thẻ của hàng đó: `item()` và `index()` thay đổi, và không có gì được tạo mới. Hãy đọc chúng ngay tại chỗ vẽ (`<Text>{shelf().title}</Text>`, `label={card()}`), đừng đọc trước vào một `const`, và đặt lại trạng thái riêng của mục khi `item()` thay đổi.
- **Mục đọc một lần thì được tạo mới**: khi `children` đọc `item()` hoặc `index()` ngay lúc tạo (`const s = shelf()`), không có gì thay đổi được theo mục kế tiếp, nên danh sách tự tạo mới từng mục. Kết quả vẫn như nhau nhưng chậm hơn: khi giữ phím, mỗi hàng đi vào được tạo mới trọn vẹn, nên TV chậm sẽ rớt khung hình. `reuse={false}` yêu cầu cách này, cho các mục có trạng thái không đặt lại được; `reuse` cho biết cách đọc như vậy là chấp nhận được. Hãy bỏ trống `reuse` khi có thể: các component của bộ kit (`Image`, `Avatar`, `Card`, …) đọc những gì bạn đưa vào ngay tại chỗ vẽ, nên thẻ làm từ chúng vẫn được dùng lại mà không cần nó, còn khi có nó, một giá trị đọc một lần sẽ hiện mục trước đó.
- **Focus trao cho một mục chưa được tạo** (Back về một thẻ ở hàng xa) sẽ tạo mục đó rồi vào đúng nó. Một hàng đã rời vùng nhìn giữ chỗ cuộn và thẻ nó nhớ, và lấy lại khi được tạo lần nữa. Hàng trống hoặc bị vô hiệu được bỏ qua.
- **`scrollIndex` không được dùng** cùng với nó, và `VirtualList` không có `fixedFocus`.
- **Danh sách dài**: một khung trống tốn ít, nhưng không phải là không tốn gì. Với hàng nghìn mục, hãy tải theo trang bằng `onEndReached`.

Đây là một tiện ích tự chọn riêng, `virtualScrollMargin`, từ `@tv-ui/adapter-solidtv/virtual-scroll-margin` và `@tv-ui/adapter-viestack/virtual-scroll-margin`. Nó áp dụng cả `scrollMargin`, nên ứng dụng chỉ cần khai báo một trong hai. Focus trao cho một mục chưa được tạo còn cần `focusScope`. Ứng dụng không import nó thì không mang theo chút mã nào của nó, và một `VirtualList` không có `scrollMargin` hoạt động như trước, dù có tiện ích hay không. Danh sách có `scrollMargin` hay không được đọc một lần, lúc tạo danh sách; giá trị của nó thì có thể thay đổi.

### Focus cố định

Với `fixedFocus`, focus đứng yên ở một chỗ trên màn hình và danh sách cuộn bên dưới nó. Dùng cho các hàng nội dung mà mắt người xem không phải chạy theo focus:

- **Qua khỏi chỗ của nó**, mỗi phím mũi tên dịch hàng đi một mục, còn focus đứng yên.
- **Gần đầu và cuối**, nơi danh sách không cuộn thêm được nữa, focus di chuyển dọc hàng: từ mục đầu tiên tới chỗ của nó, rồi tới mục cuối cùng.
- **Focus đi vào danh sách** (một phím từ hàng phía trên, một `useFocus`) và **focus được trả lại khi Back** cũng được đưa về chỗ đó. Mục mà một cú click hay một cú chạm focus thì không: nó đứng yên ở chỗ đang hiện, hàng không dời, và mask đi tới nó; phím mũi tên kế tiếp đưa focus về lại chỗ cố định.
- **Một trang được nối thêm** sau focus (hàng đang ở cuối, focus đã qua khỏi chỗ của nó) để nguyên hàng và focus ở chỗ chúng đang hiện; phím mũi tên kế tiếp đưa mục kế tiếp về chỗ đó.
- **Con lăn, kéo và Scroll Bar** vẫn cuộn danh sách theo pixel bên dưới focus; phím mũi tên kế tiếp đi tiếp từ mục đang có focus và đưa nó về lại chỗ của nó.
- **Danh sách dọc và lưới** cũng làm như vậy. Trong danh sách dọc, Lên và Xuống di chuyển các hàng bên dưới focus. Trong lưới (một danh sách dọc gồm các hàng, có `fixedFocus`), Trái và Phải di chuyển focus và chỗ của nó dọc theo hàng, còn Lên và Xuống cuộn các hàng bên dưới nó.

`fixedFocus={true}` giữ focus ở chỗ đầu tiên của danh sách (chỗ của mục đầu tiên); `fixedFocus={1}` ở chỗ thứ hai, để mục đứng trước focus vẫn còn thấy được. Danh sách báo focus hiện ở đâu qua `onFocusPlace`; một `FocusMask` đi theo nó và vẽ focus một lần cho cả danh sách. Một `FocusMask` trong một trang cuộn danh sách giao việc di chuyển cho `slideMask` của adapter (một phần của `fixedFocus`), nên nó đứng yên trên màn hình khi trang di chuyển. Ví dụ:

```tsx
import { FocusMask } from "@tv-ui/base/list/focus-mask";

const [place, setPlace] = createSignal<FocusPlace | null>(null);

<Box height={180}>
  <List fixedFocus={1} onFocusPlace={setPlace}>
    {tiles}
  </List>
  <FocusMask
    place={place()}
    border={{ width: 4, color: "#ffffffff", offset: -1 }}
    radius={12}
  />
</Box>;
```

Mask đứng yên khi chỗ của focus không đổi, nên chỉ có các mục chạy bên dưới nó, và trượt tới chỗ mới (gần hai đầu, hoặc khi focus đi vào danh sách) theo `motion` (mặc định 200 ms, không có khi giảm chuyển động). Focus được trao ngay lập tức (Back) đặt nó vào chỗ mà không trượt. Nó ẩn khi focus ở ngoài danh sách và khi con trỏ đang được dùng (`useFocusVisible`). Đặt nó sau List trong một box không có `direction`, với List ở `x` và `y` của mask (mặc định 0); khi đó các mục không tự vẽ dáng focus. `width` và `height` vẽ nó với kích thước khác mục đang focus. Một `border` bên ngoài với `offset: 0` ôm sát mục, và góc của nó là `radius` của mask cộng độ dày border; hãy truyền bán kính của các mục để các đường cong đồng tâm. Mask có kiểu dáng, với vòng focus của theme, ở [trang List của component](/components/list#focus-cố-định-và-focus-mask).

Dưới `@tv-ui/adapter-solidtv` và `@tv-ui/adapter-viestack` đây là tiện ích tự chọn `fixedFocus`, từ `@tv-ui/adapter-solidtv/fixed-focus` và `@tv-ui/adapter-viestack/fixed-focus` (nó áp dụng cả `reveal`). Không có nó, `fixedFocus` bị bỏ qua: danh sách cuộn theo `scroll` và không báo chỗ nào.

#### Đến tận cuối

Mặc định một danh sách có `fixedFocus` dừng ở cuối của nó, nên gần cuối focus đi tiếp dọc theo hàng. Thêm `scrollPastEnd` thì danh sách cuộn qua khỏi mục cuối: mỗi phím mũi tên dời hàng đi một mục cho đến mục cuối cùng, mục đó cũng về đúng chỗ, với khoảng trống phía sau. Khi đó focus, và mask phủ lên nó, chỉ di chuyển ở đầu hàng, trước khi đến chỗ của nó; với `fixedFocus={true}` mục có focus luôn nằm ở đầu danh sách.

```tsx
import { scrollPastEnd } from "@tv-ui/adapter-solidtv/scroll-past-end";

const { render } = createRendererWith([scrollPastEnd]);

<List fixedFocus scrollPastEnd onFocusPlace={setPlace}>
  {tiles}
</List>;
```

- **Focus đi vào danh sách** và **focus được trả lại khi Back** cũng về đúng chỗ như vậy, kể cả mục cuối.
- **Con lăn chuột, trackpad, kéo, đoạn trôi sau cú vuốt và Scroll Bar** dừng ở điểm cuối của chính danh sách, mục cuối cách nó đúng khoảng mục đầu cách điểm đầu, như khi không có `scrollPastEnd`: chỉ các phím đi qua khỏi đó. Khi các phím đã đưa danh sách qua khỏi điểm cuối ấy, con trỏ cuộn nó về phía đầu được, nhưng không đi xa thêm.
- **Một danh sách vừa màn hình** cũng cuộn, để mục có focus luôn ở đúng chỗ.
- **Danh sách dọc và lưới** dùng nó như vậy: các hàng cuộn tiếp cho đến khi hàng cuối nằm ở đúng chỗ.

Đây là một tiện ích tự chọn riêng, `scrollPastEnd`, từ `@tv-ui/adapter-solidtv/scroll-past-end` và `@tv-ui/adapter-viestack/scroll-past-end`: nó áp dụng `fixedFocus` (và `reveal`), nên hãy liệt kê nó thay cho `fixedFocus`. Một ứng dụng chỉ dùng focus cố định không mang theo chút mã nào của nó. Không có nó, `scrollPastEnd` bị bỏ qua và danh sách dừng ở cuối.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** lên một mục gán `$hover` cho nó và không làm gì khác: focus và mục `selected` của danh sách giữ nguyên, nên phím mũi tên tiếp theo đi tiếp từ focus.
- **Click** lên một mục chuyển focus tới nó và biến nó thành mục `selected` của danh sách, nên `onSelectedChange` và việc cuộn đi theo nó giống như đi theo remote.
- **Click** bấm vào mục dưới con trỏ (một [Button](/base/button) sẽ gọi `onPress`).
- **Click hay chạm không cuộn danh sách nào.** Mục nó focus đứng yên ở chỗ đang hiện, kể cả khi danh sách che mất một phần ở mép (mép stage, hoặc mép của parent có clip): hàng không dời, nên mở mục đó rồi quay lại bằng Back sẽ thấy hàng y như cũ. Phím mũi tên kế tiếp đi tiếp từ mục đó và cuộn như remote vẫn làm. Với `fixedFocus` hàng cũng đứng yên, và mask đi tới mục đó; phím mũi tên kế tiếp đưa focus về lại chỗ cố định. Với `scrollMargin` click cũng vậy: khoảng chừa là dành cho remote.
- **Click hay chạm lên một mục bị che ở mép, trong danh sách mà app đặt `selected`** (một hàng thể loại, bộ lọc hay tab, nơi cú nhấn là chọn) đưa mục đó vào tầm nhìn, mượt như khi remote cuộn, và không dời danh sách nào khác. Danh sách có `fixedFocus` vẫn đứng yên như trên.
- **Nhấn và kéo** trên một danh sách có các mục dài quá chỗ nó hiện sẽ cuộn nó, bằng chuột, ngón tay hay bút, có hay không có [Scroll Bar](/base/scroll-bar): quá 6 pixel (ngón tay: 10 pixel CSS) cú nhấn thành cú kéo, nội dung đi theo con trỏ, trôi tiếp sau khi thả và dừng ở chỗ các phím dừng, và không gì bị bấm hay nhận focus. Cú nhấn di chuyển ít hơn vẫn là click. Đây là extension `dragScroll` của adapter, đặt sau `scroll`; `@tv-ui/app` bật cả hai.
- **Con lăn** di chuyển danh sách đang có focus từng bước như các phím mũi tên: lăn xuống và lăn lên là Down và Up, lăn ngang hoặc vuốt trên trackpad là Right và Left. Lăn dọc trên một danh sách ngang sẽ di chuyển danh sách bao quanh nó, giống như Up và Down. `VirtualList` di chuyển và tải thêm mục theo cùng cách. Một danh sách có [Scroll Bar](/base/scroll-bar) thì cuộn theo từng điểm ảnh dưới con lăn.
- Các mục **bị vô hiệu hóa** bỏ qua việc rê chuột và click, và con lăn đi qua chúng giống như các phím.
- **Tắt con trỏ:** con trỏ tắt cho tới khi ứng dụng gọi [`usePointer`](/base/pointer); `usePointer({ enabled: false })` hoặc một accessor `enabled` sẽ tắt nó trên toàn ứng dụng. Không có công tắc riêng cho từng component: chỉ component bị vô hiệu hóa mới nằm ngoài tầm với của con trỏ.

## Trợ năng

Bản thân danh sách không đọc gì; mỗi phần tử con tự đọc nhãn của nó khi nhận focus.

## Adapter

Chạy được trên mọi adapter. Adapter đảm nhận việc điều hướng và cuộn: với `@tv-ui/adapter-solidtv`, đó là `Row`, `Column`, `VirtualRow` và `VirtualColumn` của @solidtv/solid. Adapter kiểm thử mount mọi mục của một `VirtualList` (nó không có màn hình nào cần lấp đầy).

## Theme token

Không có. [List](/components/list) có style lấy khoảng cách từ theme.
