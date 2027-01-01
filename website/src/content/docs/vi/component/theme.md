---
title: Theme
description: Hai theme TV mặc định, tối và sáng.
group: Component
order: 20
---

`@tv-ui/component` đi kèm hai theme hoàn chỉnh, được thiết kế cho stage 1920×1080 xem từ khoảng ba mét: `darkTheme` (mặc định) và `lightTheme`. Mọi component có style đọc theme qua `useTheme`, hàm này dùng `darkTheme` khi không có `ThemeProvider` nào được mount, nên các component chạy được mà không cần thiết lập gì.

## Import

```tsx
import {
  ThemeProvider,
  darkTheme,
  lightTheme,
  useTheme,
  type ThemeTokens,
} from "@tv-ui/component";
```

`ThemeProvider` và các kiểu token chính là những thứ trong [`@tv-ui/base`](/base/theme).

## Cách dùng

<tv-preview name="component/theme/usage"></tv-preview>

```tsx
// No provider: components use darkTheme.
<Button>Play</Button>;

// Light theme for the whole app.
<ThemeProvider theme={lightTheme}>
  <App />
</ThemeProvider>;

// Your brand on top of the default.
const brand: ThemeTokens = {
  ...darkTheme,
  colors: { ...darkTheme.colors, primary: "#e50914ff", ring: "#ffffffff" },
};
<ThemeProvider theme={brand}>
  <App />
</ThemeProvider>;
```

Bên trong component của riêng bạn, `useTheme()` trả về theme được cung cấp, hoặc `darkTheme`:

<tv-preview name="component/theme/panel"></tv-preview>

```tsx
function Panel(props: { children: Element }) {
  const theme = useTheme();
  return (
    <Box
      color={theme.colors.surface}
      radius={theme.radius.lg}
      padding={theme.spacing.lg}
      direction="row"
    >
      {props.children}
    </Box>
  );
}
```

## Các export

| Export | Kiểu | Mô tả |
| --- | --- | --- |
| `darkTheme` | `ThemeTokens` | Chữ sáng trên stage gần như đen. Là theme mặc định. |
| `lightTheme` | `ThemeTokens` | Chữ tối trên nền trắng. |
| `desktopDarkTheme` | `ThemeTokens` | Theme tối mật độ gọn tỉ lệ 1:1 CSS pixel cho ứng dụng biên tập trên máy tính (`sm`/`md`/`lg`: 12/16, 14/20, 18/24; `focus.ringWidth` 2, `borderWidth` 1, `scale` 1). |
| `desktopLightTheme` | `ThemeTokens` | Theme sáng mật độ gọn tỉ lệ 1:1 CSS pixel cho ứng dụng biên tập trên máy tính. |
| `useTheme` | `() => ThemeTokens` | Theme được cung cấp gần nhất, nếu không có thì là `darkTheme`. |
| `ThemeProvider` | component | Export lại từ base: props `theme` và `children`. |
| `liveTheme` | `<T = ThemeTokens>(current: () => T) => T` | Từ `@tv-ui/component/theme/live` (tùy chọn): theme đi theo `current`, để đổi theme tại chỗ. Dùng được cho mọi object token (look riêng của app bên cạnh của kit). |

## Đổi theme khi app đang chạy

Một cài đặt chuyển giữa tối và sáng đưa cho provider một theme sống, một lần, thay vì vẽ lại cả app với theme khác. `liveTheme` là tùy chọn (`@tv-ui/component/theme/live`): app không bao giờ đổi theme thì không mang theo nó.

```tsx
import { createSignal } from "solid-js";
import { ThemeProvider, darkTheme, lightTheme } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";

const [name, setName] = createSignal<"dark" | "light">("dark");

function App() {
  return (
    <ThemeProvider
      theme={liveTheme(() => (name() === "dark" ? darkTheme : lightTheme))}
    >
      <Screens />
    </ThemeProvider>
  );
}
```

Mọi component giữ cùng một object theme, và mỗi token nó đọc là token của theme hiện tại: `setName("light")` tô lại mọi node tại chỗ. Không có gì được tạo lại, nên focus, vị trí cuộn của mọi list, một dialog đang mở và focus của nó vẫn ở nguyên chỗ, không có khung hình trống. Mọi màu đổi trong cùng một khung hình, kể cả màu có transition riêng. Các phần của nó cũng sống (`const c = theme.colors` vẫn theo kịp khi đổi). Một token chép ra khỏi theme lúc setup (`const muted = theme.colors.mutedForeground`) giữ giá trị cũ: hãy đọc token ở chỗ vẽ, hoặc qua một hàm.

Không bao giờ đổi theme bằng cách vẽ lại cả app (một `<Show keyed>` hay một lần mount lại quanh nó): như vậy mất focus, vị trí cuộn và mọi dialog đang mở. Ngôn ngữ cũng được đổi tại chỗ theo cùng cách: xem [Ngôn ngữ và giao diện lúc chạy](/docs/languages).

## Giá trị token

Hai theme dùng chung mọi thứ trừ màu sắc.

| Token | Giá trị |
| --- | --- |
| `radius` | `sm` 8, `md` 12, `lg` 20, `full` 999. `full` cũng là mức bo góc lớn nhất mà mọi hình tròn do kit vẽ được phép có (pill kéo, rãnh và nút của slider, switch, thanh cuộn, thanh của toast, chấm, badge): ứng dụng có theme đặt mọi bán kính bằng 0 sẽ có góc vuông ở mọi nơi, không còn sót mặc định bo tròn nào (`roundRadius` của core, `useRound` của base). |
| `spacing` | `xs` 8, `sm` 16, `md` 24, `lg` 40, `xl` 64 |
| `typography.fontFamily` | `"Geist"` (Geist 400, phông của trang tài liệu; `startSolidTV` và `startVieStack` tải nó, xem [Ứng dụng mới](/docs/new-app#phông-chữ); khởi động cách khác thì tải font theo cách adapter của bạn yêu cầu: với adapter-solidtv là `loadFonts` của @solidtv/solid) |
| `typography.sm` / `md` / `lg` | 24/32, 30/40, 40/52 (cỡ chữ / chiều cao dòng) |
| `typography.weight` | `title` 600, `heading` 600: tiêu đề của dialog, sheet, alert dialog, trạng thái trống và trang (trang chi tiết, hero khi không có logo, trình phát), cùng tiêu đề của rail, lưới, kết quả tìm kiếm và alert được vẽ đậm vừa (semibold). Ứng dụng vẽ chúng như vậy khi đã tải Geist SemiBold (`weights: [600]` ở hàm khởi động, xem [Phông chữ](/docs/new-app#phông-chữ)); nếu không, chúng vẽ chữ thường như trước. Đặt `weight: {}` để tiêu đề dùng chữ thường, hoặc độ đậm khác cho từng vai trò. |
| `typography.display` | không đặt: tên ở hero hay trang là `lg` nhân 1.6. `narrowTheme` đặt nó trên điện thoại cầm dọc ([Ứng dụng mới](/docs/new-app#điện-thoại-cầm-dọc)). |
| `spacing.narrow` | không đặt: điện thoại cầm dọc chừa `spacing.md` ở hai bên. `narrowTheme` đặt nó bằng 16 pixel CSS, tính ra pixel stage ([Ứng dụng mới](/docs/new-app#điện-thoại-cầm-dọc)). |
| `focus` | `ringWidth` 4, `ring` `"outer"`, `ringOffset` 0, `buttons` `"fill"`, `scale` 1 (không phóng to khi focus) |
| `motion` | `duration` 200 ms, `easing` `"ease-out"`; `reduced` không đặt. Đặt `reduced: true` để giảm chuyển động ở mọi chỉ báo đang tải ([Progress](/components/progress), [Spinner](/components/spinner), [Skeleton](/components/skeleton), [Shimmer](/components/shimmer)). [Dialog](/components/dialog#chuyển-động) lớn dần từ 96% và hiện dần theo `duration` và `easing`, cả lúc mở lẫn lúc đóng, và đổi chiều cao mượt theo chúng. |
| `motion.sheet` | không đặt: [Sheet](/components/sheet#chuyển-động) từ cạnh bên vào trong 300 ms theo `[0.05, 0.7, 0.1, 1]` (chậm dần vào chỗ) và ra trong 200 ms theo `[0.3, 0, 0.8, 0.15]` (nhanh dần ra khỏi cạnh), lớp phủ mờ dần 200 ms `"ease-in-out"` cả hai chiều. Đặt `{ enter, exit, scrim }` (mỗi cái gồm `duration` và `easing`; `scrim` không bắt buộc, thiếu thì theo bảng) để dùng chuyển động khác. Các theme desktop đặt 250 ms `"ease-out"` cả hai chiều. |
| `colors.hover` | không đặt: vòng hover của `focus.hover: hoverOutline` là `colors.foreground` ở 40%. Đặt nó để vòng hover có màu riêng của ứng dụng; giữ nó nhạt hơn `colors.ring`, để hover không bao giờ trông như focus. |
| `focus.hover` | không đặt: hover của con trỏ chỉ đổi màu nền của control (`hoverFill`: nền pha 12%, nền trong suốt thành lớp màu chữ mờ, không vòng hay viền) và làm ảnh tối đi một bậc. Đặt `hoverOutline` (import từ `@tv-ui/component`) để có vòng hover bên ngoài mọi control và quanh ảnh thay vào đó, hoặc một hàm của riêng bạn từ `color` và `border` gốc của control ra dáng `$hover` cùng các giá trị gốc để quay về. |
| `focus.pressTint` | không đặt: trong lúc ngón tay (hoặc bút) nhấn một control, nền của nó ngả 24% (`PRESS_FILL_TINT`, gấp đôi mức 12% của hover) về phía `colors.foreground` (về phía `colors.background` với nền sáng), nền trong suốt thành một lớp foreground mờ, còn ảnh (ảnh của thẻ, avatar, ảnh thu nhỏ của hero) tối đi dưới một lớp đen với alpha đó, trong theme tối và theme sáng như nhau. Chuột và remote không bao giờ hiện nó. Đặt một mức nhỏ hơn hay lớn hơn, hoặc `0` để tắt giao diện khi nhấn ở mọi nơi. |
| `focus.pressAlpha` | không đặt: control đang bị nhấn giữ nguyên alpha. Đặt nó (giữ cao hơn hẳn mức 0.4 của trạng thái vô hiệu hóa) để cả control mờ đi trong lúc ngón tay nhấn. |
| `colors.pressed` | không đặt: lần nhấn ngả về phía foreground hoặc background, như hover. Đặt nó để có màu khi nhấn riêng của ứng dụng (chẳng hạn một lớp tối trong theme sáng); control đang có focus giữ nguyên nền focus. |
| `borderWidth` | không đặt: khung (ô nhập, menu, popover, hộp thoại, sheet, các biến thể viền) dày 2 pixel và ô nhập đang focus vẽ vòng focus. Các theme desktop đặt 1: khung là đường mảnh, và ô nhập đang focus chỉ đổi viền sang `colors.ring`, nên focus và hover không bao giờ làm viền dày lên hay thêm viền thứ hai. |
| `fieldHeight` | không đặt: khung của ô nhập một dòng (Input, Number Input, Select) cao bằng dòng chữ cộng `spacing.xs` ở trên và dưới. Khi đặt, khung cao ít nhất bằng giá trị này và chữ nằm giữa, nên ứng dụng cho mọi ô nhập cùng một chiều cao (ví dụ bằng nút bên cạnh). Input nhiều dòng chừa cùng khoảng ấy ở trên dòng đầu và dưới dòng cuối. |
| `fieldInset` | không đặt: chữ trong Input cách khung `spacing.sm` (cỡ `lg` là `spacing.md`), hai bên bằng nhau. Khi đặt, khoảng cách hai bên bằng giá trị này, cho cả Input một dòng và nhiều dòng. Các nút của Number Input giữ nguyên chỗ. |
| `caret` | không đặt: con trỏ nhấp nháy 500 ms mỗi pha. Đặt `caret: { blink: false }` để con trỏ đứng yên trong mọi [Input](/components/input#nhấp-nháy-con-trỏ). `caret.width` (mặc định 3) và `caret.color` (mặc định `colors.ring`) tạo kiểu cho nó; các theme desktop đặt con trỏ 1 pixel màu `colors.foreground`. |

| Màu | `darkTheme` | `lightTheme` |
| --- | --- | --- |
| `background` | `#0a0a0aff` | `#ffffffff` |
| `foreground` | `#fafafaff` | `#0a0a0aff` |
| `surface` | `#171717ff` | `#f5f5f5ff` |
| `surfaceForeground` | `#fafafaff` | `#0a0a0aff` |
| `primary` | `#fafafaff` | `#171717ff` |
| `primaryForeground` | `#171717ff` | `#fafafaff` |
| `secondary` | `#333333ff` | `#d9d9d9ff` |
| `secondaryForeground` | `#fafafaff` | `#171717ff` |
| `muted` | `#262626ff` | `#e5e5e5ff` |
| `mutedForeground` | `#a3a3a3ff` | `#5c5c5cff` |
| `destructive` | `#dc2626ff` | `#dc2626ff` |
| `destructiveForeground` | `#fafafaff` | `#fafafaff` |
| `border` | `#404040ff` | `#d4d4d4ff` |
| `ring` | `#3b82f6ff` | `#2563ebff` |
| `focus` | `#2563ebff` | `#1d4ed8ff` |
| `focusForeground` | `#ffffffff` | `#ffffffff` |
| `overlay` | không đặt | không đặt |
| `sheetOverlay` | không đặt | không đặt |

`overlay` là lớp phủ phía sau [Dialog](/components/dialog) và [Alert Dialog](/components/alert-dialog) (và sheet neo ở đáy), đen 80% khi theme không đặt; `sheetOverlay` là lớp nhạt hơn phía sau [Sheet](/components/sheet) từ cạnh bên, để ứng dụng bên cạnh vẫn đọc được: là `overlay` khi chỉ có nó, nếu không thì đen 60%. Các theme desktop đặt cả hai là đen 70%.

## Độ đậm của chữ

Chữ nhận độ đậm qua `fontWeight` của `Text` (400 thường, 500 medium, 600 semibold, 700 bold), còn các component có style và các block lấy độ đậm từ `typography.weight`. Bộ kit kèm các mặt chữ 400, 500 và 600 của Geist; ứng dụng tải những mặt chữ nó vẽ (`weights` ở hàm khởi động), và một độ đậm chưa tải mặt chữ thì vẽ bằng mặt chữ nhẹ hơn gần nhất đã tải, nếu không thì chữ thường: không bao giờ mất chữ, và không bao giờ là chữ đậm do trình duyệt tự tạo. Chữ được đo, xuống dòng và cắt bằng đúng mặt chữ nó được vẽ. Mỗi dòng dưới đây do thư viện vẽ, bằng mặt chữ ghi trước nó; khung bên dưới là một tiêu đề với độ đậm tiêu đề của theme, trên phần mô tả:

<tv-preview name="component/theme/weights"></tv-preview>

```tsx
const theme = useTheme();
const type = theme.typography;
<Text
  fontFamily={type.fontFamily}
  fontWeight={type.weight?.title}
  fontSize={type.lg.fontSize}
  lineHeight={type.lg.lineHeight}
>
  Sonic the Hedgehog 4
</Text>;
```

## Focus và phím remote

Theme không xử lý phím nào. Nó quyết định giao diện của mọi component có style khi có focus, và không có gì đổi kích thước, nên không có gì quanh control đang focus dịch chuyển:

- **Hình ảnh** (card, poster, thumbnail, ảnh đại diện hồ sơ, và focus mask trên một hàng hay lưới của chúng) vẽ một **vòng viền sát mép ảnh**, không có khoảng hở: rộng `focus.ringWidth`, màu `colors.ring`, mép trong nằm đè lên mép ảnh 1 pixel nên nền trang không lộ ra ở giữa, góc bo đồng tâm với góc của ảnh. Carousel, có khung nhìn cắt các slide, vẽ nó ngay trên mép slide, ở bên trong.
- **Các control khác** (input, slider, checkbox, link) vẽ một **vòng viền bên ngoài** mép của chúng: rộng `focus.ringWidth`, màu `colors.ring`, sát mép (cách `focus.ringOffset` khi theme đặt), góc bo theo bán kính của control. Giống một đường outline, nó không che gì và không chiếm chỗ. Các hàng và lưới có cắt (clip) chừa chỗ quanh item cho nó.
- **Control dạng nút** (Button, Tabs, Pagination, phím Keyboard, Tag, mục Sidebar, hàng Switch, mục menu và select, mục điều hướng, hàng và phím của các block) **đổi màu nền**: `colors.focus` với chữ màu `colors.focusForeground` (chữ trắng đạt từ 4.5:1 trở lên trên nó ở cả hai theme).

Hàng đầu là mặc định: vòng viền bên ngoài các ô, nút đổi màu nền khi focus. Hàng thứ hai là cùng các control đó với `{ ring: "inner", buttons: "ring" }`:

<tv-preview name="component/theme/focus"></tv-preview>

Để vẽ vòng viền bên trong mép, đặt `focus.ring` là `"inner"`. Để control dạng nút dùng vòng viền thay vì đổi nền, đặt `focus.buttons` là `"ring"`, hoặc truyền `focusStyle="ring"` cho từng control (`focusStyle="fill"` làm ngược lại):

```tsx
const look: ThemeTokens = {
  ...darkTheme,
  focus: { ...darkTheme.focus, ring: "inner", buttons: "ring" },
};
<ThemeProvider theme={look}>
  <Button>Play</Button>
  <Button focusStyle="fill">Trailer</Button>
</ThemeProvider>;
```

Giao diện focus của riêng bạn đọc cùng các token qua `focusRing(theme)` (vòng viền dưới dạng `border`: `{ width, color, offset }`, hoặc `{ width, color }` khi ở bên trong), `noRing(theme)` (giá trị gốc của nó), `focusFill(theme)` và `focusFills(theme, focusStyle)`, đều export từ `@tv-ui/component`. `ringReach(theme)` là khoảng vòng viền vươn ra ngoài mép (mặc định 4, bằng 0 khi ở bên trong): hãy chừa ngần ấy chỗ trong một hàng có cắt. Vòng viền của một hình ảnh là `imageRing(theme)` (đè lên mép ảnh 1 pixel, `IMAGE_RING_OVERLAP`: không có khoảng hở, dù `ringOffset` là bao nhiêu), với `noImageRing(theme)` là giá trị gốc và `imageRingReach(theme)` là khoảng cần chừa cho nó (`ringWidth`, bằng 0 khi ở bên trong).

`focus.scale` là 1 trong cả hai theme, nên control có focus không to lên. Để chúng to lên (nút, tag, tab, phím, card, ô hồ sơ và mọi control có style khác), đặt nó lớn hơn 1 trong theme của bạn. Một ô to lên sẽ che một phần các ô bên cạnh và chữ phía trên, nên hãy chừa khoảng trống quanh các ô trong hàng và lưới:

```tsx
const grow: ThemeTokens = {
  ...darkTheme,
  focus: { ...darkTheme.focus, scale: 1.08 },
};
<ThemeProvider theme={grow}>
  <App />
</ThemeProvider>;
```

## Adapter

Các theme là dữ liệu thuần và chạy được trên mọi adapter. Màu sắc là các chuỗi `#rrggbbaa` và `motion.easing` là một đường cong có tên; mỗi adapter tự chuyển đổi chúng cho renderer của mình.

## Trợ năng

Không có gì được đọc lên. Màu primary và foreground là gần trắng trên gần đen (và ngược lại) để đủ tương phản khi nhìn từ xa; hãy giữ điều đó khi bạn ghi đè chúng.

Các màu nền lùi xa dần khỏi `background` theo một thứ tự, mỗi màu một bậc: `surface`, rồi `muted`, rồi `secondary`. Không có hai màu nào trùng nhau, nên một màu nền luôn hiện rõ trên màu bên dưới nó (rãnh `muted` trên bảng `surface`, badge trên rãnh tab `secondary`). `foreground` và `mutedForeground` đạt độ tương phản từ 4.5:1 trở lên trên cả bốn màu, và mỗi màu `*Foreground` cũng vậy trên màu nền của nó. Khi theme không đặt `success`, `warning` hay `info`, các tone dùng màu dự phòng `#15803dff`, `#f59e0bff` và `#2563ebff`, với chữ cũng đạt từ 4.5:1 trở lên. Hãy giữ cả hai quy tắc này khi bạn viết theme của riêng mình.
