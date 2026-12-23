---
title: HeroBanner
description: Nội dung nổi bật ở đầu màn hình, với các nút của nó, và các slide để chuyển giữa những nội dung nổi bật.
group: Block
order: 43
---

`HeroBanner` hiện một nội dung nổi bật trên khắp phần đầu màn hình: ảnh nền tràn viền dưới một lớp phủ tối, một dòng eyebrow, tiêu đề lớn, một dòng thông tin, phần mô tả ngắn và một hàng nút (thường là các [Button](/components/button)). Các phần phong phú hơn đều là tuỳ chọn (opt-in): dòng xếp hạng với huy hiệu, logo của tiêu đề, các chip, nút tròn có icon, độ tuổi ở cuối hàng nút, và slide với các chấm, ảnh thu nhỏ, vuốt và hẹn giờ. Một banner không dùng phần nào thì không mang theo mã của phần đó.

## Import

```tsx
import { HeroBanner, metaLine } from "@tv-ui/block/hero";
// Các phần opt-in, mỗi phần một subpath:
import {
  HeroAside,
  HeroChip,
  HeroChips,
  HeroLogo,
  HeroRank,
} from "@tv-ui/block/hero/parts";
import { HeroButton } from "@tv-ui/block/hero/button";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { heroPortrait, heroPortraitHeight } from "@tv-ui/block/hero/portrait";
import { HeroMuteButton, heroVideo } from "@tv-ui/block/hero/video";
```

## Cách dùng

<tv-preview name="block/hero/usage"></tv-preview>

```tsx
<HeroBanner
  autofocus
  eyebrow="New season"
  title="The Glass Orchard"
  meta={["2025", "TV-14", "3 seasons", "Drama"]}
  description="Three siblings inherit a failing orchard."
  image={backdropUrl}
  actions={
    <>
      <Button onPress={play}>Play</Button>
      <Button variant="secondary" onPress={openDetails}>
        More info
      </Button>
    </>
  }
/>;
```

`metaLine(facts)` nối các thông tin như banner làm, bỏ qua giá trị rỗng: `metaLine(["2024", undefined, "PG"])` là `"2024 · PG"`.

## Billboard với slide

Banner làm billboard của màn hình Home: dòng xếp hạng có huy hiệu, logo của tiêu đề, các chip, nút có icon, nút tắt tiếng và độ tuổi ở cuối hàng nút, cùng các slide. Phím Xuống đi từ các nút tới hàng ảnh thu nhỏ; OK trên một ảnh, vuốt hoặc kéo sang ngang để chuyển slide; banner tự chuyển sau mỗi 8 giây khi focus ở nơi khác.

<tv-preview name="block/hero/billboard"></tv-preview>

```tsx
const [index, setIndex] = createSignal(0);
const item = () => featured[index()];

<HeroBanner
  autofocus
  accent="#f5a524ff"
  title={item().title}
  image={item().backdrop}
  rank={
    <HeroRank badge="TOP 10" color="#f5a524ff">
      {`#${index() + 1} in Drama today`}
    </HeroRank>
  }
  logo={<HeroLogo src={item().logo} title={item().title} height={160} />}
  meta={[item().year, item().country, item().runtime, item().age]}
  chips={
    <HeroChips>
      <HeroChip icon={star} iconFill iconColor="#f5a524ff">
        {item().rating}
      </HeroChip>
      <HeroChip color="#f5a524ff">4K</HeroChip>
      <HeroChip icon={monitor}>HDR</HeroChip>
      <HeroChip>Multi-language</HeroChip>
      <HeroChip icon={mic}>Dubbed</HeroChip>
    </HeroChips>
  }
  description={item().description}
  descriptionLines={2}
  actions={
    <>
      <HeroButton icon={play} iconFill onPress={watch}>
        Watch now
      </HeroButton>
      <HeroButton variant="secondary" icon={info} onPress={openDetails}>
        Details
      </HeroButton>
      <HeroButton variant="secondary" icon={heart} label="Add to my list" />
    </>
  }
  aside={
    <HeroAside ageRating={item().age}>
      <HeroButton
        variant="secondary"
        icon={muted() ? volumeX : volume2}
        label={muted() ? "Sound on" : "Sound off"}
        onPress={() => setMuted(!muted())}
      />
    </HeroAside>
  }
  slides={heroSlides()}
  thumbnails={featured.map((f) => f.thumbnail)}
  index={index()}
  onIndexChange={setIndex}
  interval={8000}
/>;
```

Các icon là của chính kit, từ `@tv-ui/core/icons` (vẽ bằng ảnh của adapter: `@tv-ui/app` bật sẵn). Banner vẽ slide mà `index` chỉ ra: ứng dụng đưa cho nó tiêu đề, ảnh nền và các phần của slide đó.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | bắt buộc | Tiêu đề lớn (tối đa hai dòng), trừ khi có `logo`. Theo độ đậm tiêu đề của theme (`typography.weight.title`, 600 trong các theme của bộ kit, khi ứng dụng đã tải mặt chữ đó). |
| `image` | `string` | | URL ảnh nền. Ảnh phủ kín banner và giữ nguyên tỉ lệ, không bao giờ bị kéo giãn: phóng tới khi lấp đầy cả hai chiều rồi cắt phần thừa, ở mọi kích thước stage. |
| `portrait` | `HeroPortraitFeature` | | `heroPortrait()`: trên điện thoại cầm dọc, `portraitImage` và chữ của banner cao nằm ở đáy. Chỉ đọc một lần. |
| `portraitImage` | `string` | | Với `portrait`, ảnh nền trên banner hẹp (điện thoại cầm dọc): một ảnh dọc, một poster, thay cho `image`; nơi không có nó thì `image` vẫn hiện (xem [Trên điện thoại cầm dọc](#trên-điện-thoại-cầm-dọc)). |
| `imagePosition` | `{ x: number; y: number }` | `{ x: 1, y: 0 }`, `{ x: 0.5, y: 0 }` trên banner cao có `portrait` | Phần nào của ảnh nền được giữ lại khi bị cắt: `0` giữ mép trái (trên), `1` mép phải (dưới), `0.5` phần giữa. Mặc định giữ góc trên bên phải, nơi ảnh billboard đặt chủ thể. |
| `onImageShown` | `(src: string) => void` | | Nghe mỗi ảnh mà ảnh nền hiện, khi nó đã được vẽ: ảnh đầu tiên, và với `slides` là ảnh của từng slide (xem [Ảnh đầu tiên](#ảnh-đầu-tiên)). |
| `imageFit` | `"cover" \| "width"` | `"cover"` | `"cover"` cắt `image` ở các mép banner. `"width"` vẽ trọn ảnh, rộng bằng banner và cao theo đúng tỉ lệ của ảnh, kéo xuống dưới banner, sau hàng kế tiếp (xem [Ảnh nền cao hơn](#ảnh-nền-cao-hơn)). |
| `backdrop` | `Element` | | Vẽ thay cho `image`, dưới lớp phủ: một trailer tắt tiếng, một [LiveTexture](/components/live-texture) của video. |
| `header` | `Element` | | Vẽ đè lên phần trên của banner, trên ảnh và một lớp phủ riêng: thanh menu của màn hình, để ảnh nền chạy lên tới dưới nó (xem [Dưới thanh menu](#dưới-thanh-menu)). **Lên** từ nội dung banner đi tới nó, **Xuống** trở lại. |
| `eyebrow` | `string` | | Một dòng ngắn trên tiêu đề, viết hoa. |
| `rank` | `Element` | | Một dòng trên tiêu đề: một `HeroRank`. |
| `logo` | `Element` | | Vẽ thay cho tiêu đề: một `HeroLogo`. |
| `meta` | `readonly string[]` | | Các thông tin trên một dòng, nối bằng " · ". |
| `chips` | `Element` | | Một hàng dưới dòng thông tin: `HeroChips` chứa các `HeroChip`. |
| `description` | `string` | | Kết thúc bằng "…" sau `descriptionLines` dòng. |
| `descriptionLines` | `number` | `3` | |
| `actions` | `Element` | | Các nút, xếp trong một `List` ngang. |
| `aside` | `Element` | | Ở đầu phải của hàng nút, khi đó hàng nút trải hết banner: một `HeroAside`. Trên stage hẹp (điện thoại cầm dọc, `isNarrow`) nó đi ngay sau các nút, cách một khoảng `spacing.lg`. |
| `accent` | `Color` | `colors.ring` | Chấm hiện tại và vòng của ảnh thu nhỏ hiện tại. |
| `slides` | `HeroSlidesFeature` | | `heroSlides()`: chấm, ảnh thu nhỏ, vuốt và hẹn giờ. Chỉ đọc một lần. |
| `video` | `HeroVideoFeature` | | `heroVideo()`: một trailer ở chỗ của ảnh nền, ảnh mờ đi khi nó hiện, chữ thu gọn với `compact` (xem [heroVideo](#herovideo)). Chỉ đọc một lần. |
| `index` | `number` | | Slide đang hiện (controlled). |
| `defaultIndex` | `number` | `0` | Slide hiện đầu tiên khi không có `index`. |
| `onIndexChange` | `(index: number) => void` | | Được gọi với slide mà ảnh thu nhỏ, cú vuốt hoặc hẹn giờ chuyển tới. |
| `count` | `number` | số `thumbnails` | Số slide. |
| `thumbnails` | `readonly string[]` | | Mỗi slide một ảnh (16:9), vẽ thành một hàng ảnh thu nhỏ nhận focus. |
| `interval` | `number` | tắt | Chuyển sang slide kế sau mỗi chừng ấy mili giây khi focus không ở trong banner. |
| `autofocus` | `boolean` | `false` | Các nút nhận focus khi banner được mount. |
| `width` | `number` | chiều rộng stage | `useViewport()`: 1920 trên TV, bằng cửa sổ với ứng dụng desktop có stage lớn hơn. |
| `height` | `number` | `640` | Với `portrait`, banner hẹp cao bằng hoặc hơn chiều rộng đặt chữ trên lớp phủ dâng lên từ đáy (xem [Trên điện thoại cầm dọc](#trên-điện-thoại-cầm-dọc)). |
| `contentWidth` | `number` | `960`, hoặc chiều rộng banner trừ lề khi hẹp hơn | Chiều rộng cột chữ. Trên stage hẹp (của điện thoại), nó co lại cho vừa. |
| `bottomFade` | `number` | `0.3` | Phần chiều cao của ảnh nền (của banner, hoặc của ảnh với `imageFit="width"`) mà trên đó ảnh nền mờ dần vào `colors.background` ở đáy, để mép của nó không bao giờ lộ ra trên hàng bên dưới (xem [Mép dưới](#mép-dưới)). `0` thì tắt. |

Không có `slides` thì `index`, `defaultIndex`, `onIndexChange`, `count`, `thumbnails` và `interval` không làm gì. Cột nội dung tựa vào lề dưới của banner: hãy cho banner chiều cao đủ cho các phần của nó (billboard có logo, chip và ảnh thu nhỏ cần khoảng 760 ở 1080p với mô tả hai dòng).

## Mép dưới

Ảnh nền mờ dần vào `colors.background` của theme ở đáy banner: từ màu nền với alpha 0, qua 30% dưới cùng của banner (`bottomFade`), tới chính màu nền ở mép dưới. Một rail bên dưới banner, trên màn hình cùng màu nền, không gặp mép nào. Lớp mờ này, và lớp phủ sau chữ, mỗi cái là một quad gradient do renderer vẽ (`colorEnd` của một box), trên cả hai adapter: không có chồng dải, nên không có vệt và không phải vẽ thêm gì trên TV cũ. Chúng lấy màu của theme, ở dark và light, và theo một theme được đổi khi app đang chạy.

```tsx
<HeroBanner title="Taller fade" image={still} bottomFade={0.4} />;
```

## Ảnh nền cao hơn

Với `imageFit="width"`, `image` được vẽ trọn vẹn: rộng bằng banner và cao theo đúng tỉ lệ của ảnh, đáy ảnh không bao giờ bị cắt. Một ảnh 16:9 trên banner rộng 1920 cao 1080, nên trên một billboard cao 860 nó kéo xuống 220 pixel dưới banner, sau rail đầu tiên; trang vẽ rail sau banner nên rail nằm trên ảnh. Box của chính banner vẫn cao `height`: trang xếp hàng kế tiếp ở chỗ cũ, việc cuộn và focus không đổi. Lớp phủ sau chữ và lớp mờ ở đáy đi xuống cùng ảnh, nên ảnh tan vào `colors.background` ở chính mép dưới của nó (lớp mờ là `bottomFade` của chiều cao ảnh). Khi chưa biết kích thước ảnh, nó được coi là 16:9, nên ảnh phim được đặt đúng ngay khung đầu tiên. Một ảnh thấp hơn banner (ảnh rất rộng) vẫn phủ kín banner như `"cover"`. Nó vẽ đúng các node như `"cover"`, chỉ lớn hơn: TV cũ không phải vẽ thêm gì.

```tsx
<HeroBanner
  title="Whole picture"
  image={still}
  imageFit="width"
  height={860}
/>;
```

## Trên điện thoại cầm dọc

Trên điện thoại cầm dọc (banner hẹp: `isNarrow` theo chiều rộng của nó, một stage rộng dưới 1200), một ảnh phim ngang chỉ là một dải mỏng ở đầu màn hình. Hãy bật `portrait={heroPortrait()}` (tùy chọn), cho mỗi slide một ảnh dọc, `portraitImage`, và cho banner một chiều cao dọc, `heroPortraitHeight(width, stageHeight)`: tỉ lệ poster (2:3) theo chiều rộng banner, tối đa 82% chiều cao stage (`HERO_PORTRAIT_SHARE`), để tiêu đề của hàng kế tiếp vẫn lộ ra trên mép dưới màn hình. Đọc chiều cao stage ngay nơi banner vẽ (`useViewport().height`): thanh trình duyệt của điện thoại hiện ra rồi ẩn đi sẽ đổi chiều cao tại chỗ, không có gì phải tạo lại.

```tsx
import { HeroBanner } from "@tv-ui/block/hero";
import { heroPortrait, heroPortraitHeight } from "@tv-ui/block/hero/portrait";
import { isNarrow } from "@tv-ui/core";

const stage = useViewport();
const phone = () => isNarrow(theme, stage().width);

<HeroBanner
  title={movie.title}
  image={movie.still}
  portraitImage={movie.poster}
  portrait={heroPortrait()}
  height={phone() ? heroPortraitHeight(stage().width, stage().height) : 860}
/>;
```

Khi chưa biết kích thước, `portraitImage` mà banner vẽ được coi là một poster (2:3), không phải ảnh phim: một renderer giải mã ảnh theo kích thước khung vẽ nó (@js-stack/renderer) chỉ giải mã poster một lần, đúng tỉ lệ của nó, và khung hình đầu tiên nó hiện là đúng (khi còn coi là 16:9, điện thoại từng giải mã nó theo kích thước ảnh phim, hiện một khung bị cắt sai, rồi giải mã lại).

Trên banner hẹp, ảnh nền là `portraitImage`, nếu không có thì là `image` (một slide không có poster hiện ảnh phim, được cắt để phủ kín banner). Một banner hẹp cao bằng hoặc hơn chiều rộng giữ trống một phần tư phía trên của ảnh, và đặt chữ, nút, thumbnail và các chấm ở đáy, trên một lớp phủ dâng lên từ màu nền ở alpha 0 tới màu nền ở 90% tại 60% chiều cao rồi giữ nguyên; lớp mờ ở đáy sau đó đưa nó vào `colors.background`, ở cả theme tối lẫn sáng. Ở đó ảnh giữ phần giữa phía trên trong khung nhìn (`imagePosition` vẫn được ưu tiên). Hai quad thay cho hai quad của banner rộng: không phải vẽ thêm gì. Trên TV, desktop hay máy tính bảng, banner vẽ `image` như trước. Với `slides`, poster chuyển mờ giữa các slide giống ảnh phim. Banner không có `portrait` không mang theo chút mã nào của nó.

Trên điện thoại cầm dọc (mọi theme từ `narrowTheme`, có hay không có `portrait`), một `HeroButton` cao 36 pixel CSS, vừa một ngón tay, với `spacing.sm` giữa biểu tượng và chữ; hàng nút của trang một tựa phim (`TitleDetail`) và skeleton của nó cũng vậy. TV, desktop và máy tính bảng giữ một dòng chữ cỡ vừa với `spacing.xs` phía trên và phía dưới.

## Dưới thanh menu

Trên màn hình chính, billboard bắt đầu từ mép trên của màn hình và thanh menu nằm đè lên ảnh của nó, không còn dải nền trơn phía trên. `first` của [NavLayout](/blocks/nav-layout) trao thanh menu cho hàng đầu tiên của trang, và banner vẽ nó làm `header`, sau ảnh, dưới một lớp phủ ngắn giữ cho menu dễ đọc:

```tsx
<NavLayout
  items={items}
  value={section()}
  onValueChange={setSection}
  first={(bar) => <HeroBanner height={860} header={bar} {...billboard} />}
>
  <ContentRail title="Trending" items={trending} />
</NavLayout>;
```

Hãy cộng chiều cao của thanh menu vào chiều cao các phần của banner cần. Focus vẫn đi từ thanh menu xuống banner và trở lên.

## Các phần

### HeroRank

Một huy hiệu nhỏ màu `color` (mặc định `colors.ring`) và một dòng chữ: `<HeroRank badge="TOP 10">#1 in Action today</HeroRank>`.

### HeroLogo

Ảnh tiêu đề, một ảnh nền trong suốt, được đặt vừa trong `width` x `height` (mặc định 640, hoặc bằng cột chữ khi hẹp hơn, x 200) và tựa vào góc dưới bên trái của khung. Khung giữ nguyên kích thước nên không gì xê dịch khi ảnh tới; ảnh hiện khi đã biết kích thước. Khi adapter không vẽ ảnh và khi không có `src`, nó vẽ `title` như banner vẽ. Ảnh chưa tới sau `HERO_LOGO_WAIT` (800 ms: mạng chậm, hoặc TV không bao giờ tải được), ảnh lỗi hay ảnh không có kích thước thì để `title` trong khung của nó, tựa vào cạnh dưới khung, với số dòng vừa khung; logo tới muộn sẽ thế chỗ. Logo tới ngay thì không hiện tiêu đề trước. Tiêu đề đã hiện vì chưa có `src` (dữ liệu của trang tới sau banner) thì ở lại trong khung cho tới khi ảnh vào: không có chỗ trống giữa hai thứ. Cùng địa chỉ được truyền lại (dữ liệu của trang được hỏi lại: kéo để làm mới, đổi ngôn ngữ) thì logo vẫn hiện như cũ: không chờ, không nháy ra tiêu đề; chỉ địa chỉ mới mới chờ ảnh của nó. Ảnh SVG được nhận ra qua địa chỉ (`.svg`, `data:image/svg+xml`); với địa chỉ khác thì đặt `svg`. Khi có `width`, tiêu đề đứng thay xuống dòng theo bề rộng đó. Với `keepBox`, tiêu đề đứng trong khung, tựa vào cạnh dưới, cả khi không có `src` và khi adapter không vẽ ảnh, nên khung giữ nguyên kích thước dù gì tới: `logo` của một [Title Detail](/blocks/title-detail), được bố cục trước khi trang biết tiêu đề có logo hay không.

### HeroChip và HeroChips

Một viên thuốc mềm quanh chữ (`children`), một `icon` vector (với `iconColor` và `iconFill`), một ảnh riêng (`image`, `imageWidth`: dấu của một định dạng âm thanh hay hình ảnh), hoặc cả hai. Nó được tô `colors.secondary` ở 60%, hơi trong suốt trên ảnh nền, không có khung, và bo tròn hẳn (vuông khi `radius.full` của theme là 0). `color` làm nổi chip: một khung mảnh và chữ theo màu đó. Hãy cho ngôi sao của điểm đánh giá màu của theme, `iconColor={theme.colors.primary}`, thay vì một màu viết cứng, để nó theo theme. `HeroChips` xếp chúng thành một hàng. Chip không nhận focus.

### HeroButton

Một nút cao bằng hàng nút: chữ có `icon` phía trước, hoặc chỉ một icon tròn (hãy đặt `label`). `variant` `"primary"` (mặc định) dùng `colors.primary` với chữ `primaryForeground`, tức nền trắng chữ tối ở theme tối; `"secondary"` là nền tối trong suốt. `iconFill` tô kín icon (trái tim khi nội dung đã ở trong danh sách).

### HeroAside

Phần cuối của hàng nút: các phần tử con (control, như nút tắt tiếng tròn) trong một list ngang, rồi `ageRating` sau một vạch chia mảnh.

### heroSlides

`heroSlides({ swipe, dots, label, crossfade })`: `swipe` (mặc định `true`) chuyển slide khi vuốt hoặc kéo sang ngang; `dots` (mặc định `true`) vẽ mỗi slide một chấm, chấm hiện tại là một viên thuốc dài màu `accent`, cao `spacing.xs`, ở lề trái của banner; khi có ảnh thu nhỏ, trên TV, desktop hay máy tính bảng các chấm chung dòng dưới hàng nút với hàng ảnh thu nhỏ, hàng này nằm ở đầu bên phải của dòng, tựa vào lề dưới của banner, còn trên điện thoại cầm dọc (banner hẹp) hàng ảnh thu nhỏ bắt đầu từ lề trái dưới hàng nút và các chấm xuống một dòng riêng dưới nó (không có ảnh thu nhỏ thì các chấm nằm trên một dòng riêng dưới hàng nút ở mọi kích thước); `label(index, count)` là điều một ảnh thu nhỏ đọc lên (mặc định "Slide 2 of 5"). `crossfade` là thời gian ảnh nền chuyển mờ sang ảnh của slide kế, tính bằng mili giây (mặc định gấp đôi `motion.duration` của theme, 400 ms, theo `motion.easing`; `0` thì đổi ngay).

Ảnh nền giữ nhiều nhất hai ảnh. Ảnh của slide kế chờ ở alpha 0 trên ảnh đang hiện cho tới khi tải xong, rồi hiện dần lên trên nó, và ảnh bên dưới được bỏ đi: ảnh đang hiện vẫn nguyên vẹn tới lúc đó, nên không có khung trống hay chớp giữa các slide. Một slide được chọn khi đang chuyển mờ sẽ chờ lần chuyển đó xong; một slide được chọn khi ảnh kế còn đang tải sẽ thế chỗ ảnh đó. Khi giảm chuyển động, ảnh đổi ngay khi tải xong. Ảnh khi màn hình quay lại hiện ngay; ảnh đầu tiên hiện dần (xem [Ảnh đầu tiên](#ảnh-đầu-tiên)).

### Ảnh đầu tiên

Với `slides`, ảnh đầu tiên mờ dần hiện ra khi nó đã vào: một lớp che màu nền của ảnh nền (`colors.surface`) nằm trên chỗ của nó trong khi ảnh tải, rồi mờ đi trong thời gian chuyển mờ và biến mất; khi giảm chuyển động, hoặc khi ảnh đã vào trong vòng `HERO_VEIL_GRACE` (100 ms: ảnh đã giải mã sẵn, màn hình được dựng lại khi Back), nó đi ngay. Một lần mờ, không bao giờ ảnh bật ra đột ngột, và không còn node nào sau đó. `onImageShown(src)` báo cho app khi một ảnh đã được vẽ: app có thể giữ lại những gì sẽ chia mạng với ảnh đầu tiên (logo, thumbnail, cả một màn hình poster) cho tới lúc đó, như LinkFim làm trên điện thoại.

```tsx
const [pictureIn, setPictureIn] = createSignal(false);

<HeroBanner
  image={movie.backdrop}
  slides={heroSlides()}
  onImageShown={() => setPictureIn(true)}
  logo={
    <HeroLogo
      src={pictureIn() ? movie.logo : undefined}
      title={movie.title}
      keepBox
    />
  }
/>;
```

### heroVideo

`heroVideo({ shown, layer, fade, control })`, từ `@tv-ui/block/hero/video`, truyền vào `video` của banner: một trailer ở chỗ của ảnh nền. Banner vẫn vẽ ảnh của nó (hoặc ảnh của các slide) như trước; khi `shown()` là true, ảnh mờ dần trong `fade` mili giây (mặc định gấp đôi `motion.duration` của theme; đổi ngay khi giảm chuyển động) và thứ nằm dưới nó hiện ra, dưới các lớp phủ, chữ và các nút; khi nó thành false, ảnh hiện lại dần. Thứ đang phát là của app:

- `layer`: vẽ ở chỗ của ảnh khi video hiện, một [LiveTexture](/components/live-texture) của một `<video>` app phát. Chạy như nhau trên mọi adapter.
- Một trình phát không vẽ được vào stage (một `<iframe>` nhúng, lớp video của TV) phát phía sau một stage trong suốt: khởi động renderer với `seeThrough: true` (`startVieStack`; `@solidtv/renderer` vốn đã xoá về trong suốt), truyền `seeThrough` cho `AppFrame` (hoặc `nav.Frame`), đặt màu nền của theme lên phần tử `html` của trang, và đặt trình phát trong một hộp cố định `z-index: -1` tại `place()` của `control` (pixel stage, từ `bounds` của adapter, nhân với tỉ lệ của stage). Nó không cuộn theo trang: `offset()` của `control` là quãng các list quanh banner đã cuộn nó đi (0 khi đứng yên); đọc lại nó từ `onScroll` của adapter và dừng video khi nó khác 0.

Khi nào bắt đầu (sau khi slide đứng yên một lúc), tắt tiếng, và khi nào dừng (slide chuyển, trang cuộn, app xuống nền) là việc của app. `HeroMuteButton`, cùng subpath, là nút tắt tiếng tròn đi kèm: một `HeroButton` `secondary` với biểu tượng âm thanh, bị gạch khi `muted`, và một `label` ("Sound on" khi đang tắt tiếng); đặt nó ở đầu `aside` của banner khi video đang phát, và trả focus về nút đầu tiên khi nó đi mất.

#### Thu gọn chữ khi video phát

`compact: true` (hoặc `{ scale, delay, scrim }`) thu gọn chữ của banner khi video hiện, để thấy được video. Khi đó chữ đi qua feature: tạo feature một lần, đưa cho `text()` của nó phần chữ của banner (`title`, `eyebrow`, `rank`, `logo`, `meta`, `chips`, `description` và `descriptionLines` mà bạn vẫn đưa cho banner; giá trị thay đổi, như thông tin của một slide, thì đưa dạng hàm) và spread kết quả lên banner. Nó đặt các dòng vào đúng chỗ của banner trong các hộp gập được; banner thường không chứa chút code nào của phần này. Khi video phát các dòng trên tiêu đề (eyebrow, hạng) và dưới nó (thông tin, chip, mô tả) mờ đi và gập lại về chiều cao 0, tiêu đề hoặc logo của nó thu nhỏ còn `scale` (mặc định `HERO_COMPACT_SCALE`, 0.6) từ góc dưới bên trái, và các lớp phủ sau chữ chỉ giữ `scrim` độ đậm (mặc định `HERO_COMPACT_SCRIM`, 0.35). Các nút và `aside` đứng yên tại chỗ. Nó mở ra lại khi:

- focus chuyển lên các nút (Trái hoặc Phải giữa chúng, hoặc vào chúng từ `aside` hay một hàng): focus đang nằm sẵn trên chúng lúc video bắt đầu không giữ nó mở;
- con trỏ ở trên cột chữ (với `slides`, trên bề mặt vuốt ở đó; chỉ trên video thì không tính);
- app báo con trỏ đang ở trên một nút của chính nó bằng `control.hover(true)` và `false` (truyền từ `onHover` của các nút).

Nó gập lại sau `delay` mili giây (mặc định `HERO_COMPACT_DELAY`, 1500) kể từ khi focus hoặc con trỏ rời đi, và mở ra ngay khi video dừng (`shown()` false: hết video, slide khác). Khi giảm chuyển động nó đổi ngay. `control.folded()` cho biết lúc này nó có đang gập không.

```tsx
const video = heroVideo({
  shown,
  control: (c) => (control = c),
  compact: true,
});
const text = video.text({
  title: () => slide().title,
  rank: <HeroRank badge="TOP 10">{slide().rankLine}</HeroRank>,
  meta: () => slide().meta,
  description: () => slide().overview,
});

<HeroBanner
  {...text}
  image={slide().backdrop}
  video={video}
  actions={
    <HeroButton icon={play} onHover={(e) => control?.hover(!!e)} onPress={play}>
      Play
    </HeroButton>
  }
/>;
```

Không có `compact`, `text()` trả lại đúng các prop đó, nên app bật tắt nó chỉ bằng một tùy chọn.

## Focus và phím remote

- Các nút là một [List](/components/list) ngang: **Trái / Phải** di chuyển giữa chúng, **Enter** nhấn một nút. Có `aside` thì **Phải** từ nút cuối đi tiếp tới các control của nó (nút tắt tiếng).
- Có `slides` và `thumbnails` thì hàng nút và hàng ảnh thu nhỏ là một list dọc (trên TV hàng ảnh thu nhỏ nằm dưới hàng nút, ở đầu bên phải): **Xuống** đi tới ảnh thu nhỏ (đúng ảnh của slide hiện tại), **Lên** trở lại nút vừa có focus. **Trái / Phải** di chuyển giữa các ảnh và **Enter** chuyển tới slide đó. Mỗi ảnh thu nhỏ chỉ hiện một vòng: ảnh có focus nhận vòng focus của ảnh (không khe hở, không phóng to), ảnh của slide hiện tại một vòng màu accent khi nó không có focus. Các chấm không nhận focus.
- Hẹn giờ chờ khi focus ở bất cứ đâu trong banner, và khi ngón tay hoặc chuột đang nhấn trên nó. Nó cần `activeNode` và `parentNode` của adapter (extension `focusScope`, bật sẵn với `@tv-ui/app`).
- Đặt banner và các rail bên dưới trong một `List` dọc: **Xuống** đi từ đáy banner tới rail đầu tiên, **Lên** quay lại.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, rê chuột lên một nút sẽ hiện kiểu hover của nó, lên một ảnh thu nhỏ sẽ làm nó tối đi một bậc (một vòng mảnh với `focus.hover: hoverOutline`), và click sẽ focus rồi nhấn nó: trên ảnh thu nhỏ, nó chuyển tới slide đó. Hover không bao giờ di chuyển focus. Với `slides`, vuốt ngang trên banner (ngón tay di chuyển hơn 64 pixel, chủ yếu theo chiều ngang) hoặc kéo bằng chuột sẽ chuyển slide: sang trái là slide kế, sang phải là slide trước. Một chuyển động chủ yếu lên xuống được để lại cho trang, trang cuộn theo ngón tay và trôi tiếp sau đó (với `dragScroll` của adapter, trên cả hai adapter), cũng như con lăn chuột trên banner cuộn trang; một cú chạm lên ảnh nền không chuyển gì và giữ focus nguyên chỗ. Các nút của `header` nằm trên bề mặt vuốt: click hay chạm vào một mục menu trên ảnh sẽ focus rồi nhấn nó, và focus ở đó không làm slide dừng.

## Khả năng tiếp cận

Mỗi nút đọc nhãn của chính nó; một `HeroButton` tròn không có chữ nên hãy đặt `label`. Một ảnh thu nhỏ đọc vị trí của nó và có phải slide hiện tại không ("Slide 2 of 5, selected"). Chữ của banner được vẽ ra, không được đọc: hãy đặt cho nút chính một nhãn nêu tên nội dung khi cần, như `label="Play The Glass Orchard"`.

## Theme tokens

`colors.background` (lớp phủ sau chữ, ở 58% mờ dần sang phải; lớp mờ ở đáy, từ alpha 0 tới màu nền; lớp phủ của header, ở 55% mờ dần xuống dưới: mỗi cái là một quad gradient), `surface` (nền chờ của ảnh nền), `foreground`, `mutedForeground`, `primary` và `primaryForeground` (một `HeroButton` primary), `secondary` (một nút secondary, ở 72%; nền của chip, ở 60%), `ring` (accent mặc định), `focus` và `focusForeground` (nút có focus, chữ của huy hiệu); `typography.lg` (tiêu đề, ×1.6), `md`, `sm`; `spacing.xl` (lề: lề hai bên của banner là `sideInset(theme, width)`, `xl` ở bề rộng 1920, `lg` trên máy tính bảng, `spacing.narrow`, 16 px CSS, trên điện thoại), `md`, `sm`, `xs` (các chấm); `radius.md`, `sm`, `full` (viên thuốc của chip); `focus.ringWidth` (vòng focus và vòng accent của ảnh thu nhỏ); `borderWidth` (khung của chip được làm nổi, một nửa; vòng hover của ảnh thu nhỏ với `hoverOutline`).
