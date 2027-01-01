---
title: Keyboard
description: "Bàn phím ảo có style cho remote: bố cục là dữ liệu, focus đi theo vị trí phím, gõ vào một Input."
group: Component
order: 32
---

`Keyboard` là bàn phím ảo cho TV: các phím mũi tên của remote di chuyển giữa các phím, OK gõ phím đang có focus. Nó gõ vào một [Input](/components/input) được gắn với nó, hoặc giữ một giá trị của riêng nó. Mỗi bố cục là dữ liệu (các hàng phím), nên QWERTY và các trang số mặc định, các bố cục opt-in (thứ tự ABC, bàn phím số, email, địa chỉ web, tìm kiếm, tiếng Việt, tiếng Tây Ban Nha, tiếng Đức) và bố cục của riêng bạn đều hoạt động như nhau. Nó là các phím của theme trên một tấm nền `surface`, được xây dựng trên [Keyboard](/base/keyboard) của base.

Focus đi theo vị trí của phím trên màn hình, không theo một cột được nhớ cho mỗi hàng: Up và Down tới phím ở hàng kế tiếp nằm dưới tâm phím đang focus, hoặc tâm gần nhất khi không có phím nào nằm dưới, nên phím cách rộng, Shift và Delete thẳng hàng đúng như ta thấy. Khi đổi bố cục (`?123`, `ABC`, Shift, một ngôn ngữ khác), focus tới phím nằm dưới vị trí cũ.

## Import

```tsx
import { Keyboard, createKeyboardTarget } from "@tv-ui/component";
// Opt-in layouts, one export each:
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
```

## Cách dùng

Gắn bàn phím với một Input bằng `createKeyboardTarget()`: đưa `target.input` vào `extensions` của Input và `target` vào Keyboard. Khi đó các phím chèn chữ tại caret của Input, Delete xóa ký tự trước caret, `<` và `>` di chuyển caret, Clear xóa trống ô nhập và Done gọi `onSubmit` của Input. Khi một phím có focus, ô nhập hiện caret của nó.

<tv-preview name="component/keyboard/usage"></tv-preview>

```tsx
const target = createKeyboardTarget();

<List orientation="vertical" gap={24}>
  <Input
    label="Name"
    placeholder="Type with the remote"
    width={872}
    extensions={[target.input]}
    onSubmit={(value) => save(value)}
  />
  <Keyboard autofocus target={target} />
</List>;
```

Các bố cục mặc định là QWERTY (với Shift cho một chữ hoa và Caps lock) và hai trang số và ký hiệu: `?123` mở trang thứ nhất, `#+=` trang thứ hai, `ABC` quay về chữ cái.

### Số và ký hiệu

`defaultLayout` chọn bố cục hiện đầu tiên, theo id: `"abc"`, `"123"` hoặc `"#+="`. Một Input che ký tự nhận các phím như mọi Input khác và không bao giờ đọc chúng ra:

<tv-preview name="component/keyboard/symbols"></tv-preview>

```tsx
const target = createKeyboardTarget();

<List orientation="vertical" gap={24}>
  <Input label="Password" width={872} masked extensions={[target.input]} />
  <Keyboard autofocus target={target} defaultLayout="123" />
</List>;
```

### Thứ tự chữ cái

`alphabetLayout` xếp chữ cái theo thứ tự, bảy chữ một hàng, như nhiều bàn phím TV. Id của nó là `"abc"`, nên nó dùng được với các trang số mặc định:

<tv-preview name="component/keyboard/alphabet"></tv-preview>

```tsx
import { alphabetLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[alphabetLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Lưới chữ và số

`alphanumericGridLayout` là một lưới 12 cột bằng nhau: `a` đến `l`, `m` đến `x`, rồi `y`, `z` và `0` đến `9`. Hàng cuối có `#$%` (sang trang ký hiệu), Shift, `@`, `.`, Space rộng, Clear và Delete. Shift, Space và Delete hiện icon (`arrowUpFromLine`, `space` và `deleteLeft` từ `@tv-ui/core/icons`), do chính bố cục này vẽ: chỉ app nào import nó mới mang theo code icon. Bố cục không có phím Done; Back rời bàn phím. Id của nó là `"abc"`, nên phím `ABC` của trang ký hiệu quay về đúng nó. `variant="outline"` vẽ phím có viền và tô kín phím đang focus:

<tv-preview name="component/keyboard/grid"></tv-preview>

```tsx
import { alphanumericGridLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  variant="outline"
  size="lg"
  layouts={[alphanumericGridLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

Focus vẫn đi theo vị trí. Từ `3` bấm Xuống sẽ tới Space, phím nằm dưới tâm của nó, và từ Space bấm Lên sẽ tới `4`, phím nằm trên tâm của nó. `#$%`, Clear và Delete, mỗi phím rộng bằng hai phím, có tâm nằm đúng trên đường giữa hai phím và chồng lên cả hai như nhau, nên bấm Lên sẽ tới phím bên phải: `z`, `7` và `9`. `#$%` và `ABC` nằm cùng một chỗ, nên chuyển sang trang ký hiệu rồi quay lại thì focus vẫn ở chỗ cũ.

### Bàn phím số

`numericLayout` là bàn phím số có dấu thập phân và phím di chuyển caret; `pinLayout` là bàn phím PIN có Clear và một phím Done rộng; `phoneLayout` là bàn phím điện thoại có `*`, `#` và `+`. Không có `target`, bàn phím sửa `value` của riêng nó:

<tv-preview name="component/keyboard/numberPads"></tv-preview>

```tsx
import {
  numericLayout,
  phoneLayout,
  pinLayout,
} from "@tv-ui/component/keyboard/layouts";

const [pin, setPin] = createSignal("");

<List gap={64}>
  <Keyboard layouts={[numericLayout]} />
  <Keyboard layouts={[pinLayout]} value={pin()} onValueChange={setPin} />
  <Keyboard layouts={[phoneLayout]} />
</List>;
```

### Email

`emailLayout` đặt `@`, `.`, `_`, `-` và `.com` trong tầm tay, cùng một hàng tên miền phổ biến, mỗi phím gõ cả một đoạn (`@gmail.com`):

<tv-preview name="component/keyboard/email"></tv-preview>

```tsx
import { emailLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[emailLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Địa chỉ web

`urlLayout` có `/`, `.`, `:`, `-`, `.com`, `www.` và `https://`, không có phím cách, và Go thay cho Done:

<tv-preview name="component/keyboard/url"></tv-preview>

```tsx
import { urlLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[urlLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Tìm kiếm

`searchLayout` là một lưới gọn từ a tới z và 0 tới 9, sáu phím một hàng, với Space, Delete, Clear và một phím Search rộng. Ở đây bàn phím tự giữ chuỗi tìm kiếm và kết quả đi theo nó:

<tv-preview name="component/keyboard/search"></tv-preview>

```tsx
import { searchLayout } from "@tv-ui/component/keyboard/layouts";

const [query, setQuery] = createSignal("");

<Box direction="row" gap={64}>
  <Keyboard layouts={[searchLayout]} value={query()} onValueChange={setQuery} />
  <Results query={query()} />
</Box>;
```

### Bàn phím TV gọn

Bàn phím TV gọn vừa một cột hẹp cạnh kết quả tìm kiếm: sáu phím vuông một hàng, Space (rộng 2), Delete và Clear ở trên cùng với các phím chuyển trang, rồi a tới z theo thứ tự chữ cái và các chữ số. `compactLayouts` là bộ tiếng Anh (chữ cái, rồi `&?` sang `compactSymbolsLayout`); `compactVietnameseLayouts` thêm `ăá`, mở `compactAccentsLayout`: ă â đ ê ô ơ, rồi ư và năm phím dấu, đặt dấu như `vietnameseLayout`. Trang nào cũng rộng sáu đơn vị, nên bàn phím không đổi bề rộng khi chuyển trang. Nó không có phím Done: tìm kiếm đi theo những gì được gõ. Space, Delete và Clear có icon; tạo các bố cục bằng `withKeyIcons` (hoặc truyền `keyIcon`) để vẽ chúng:

<tv-preview name="component/keyboard/compact"></tv-preview>

```tsx
import { compactVietnameseLayouts } from "@tv-ui/component/keyboard/layouts";
import { withKeyIcons } from "@tv-ui/component/keyboard/icons";

<Keyboard
  layouts={compactVietnameseLayouts.map(withKeyIcons)}
  value={query()}
  onValueChange={setQuery}
/>;
```

### Tiếng Việt

`vietnameseLayout` thêm các chữ ă â đ ê ô ơ ư và năm phím dấu thanh (sắc, huyền, hỏi, ngã, nặng). Gõ một từ, rồi chọn dấu: dấu được đặt lên nguyên âm theo quy tắc chính tả (`hoa` + sắc thành `hóa`, `muôn` + sắc thành `muốn`, `qua` + sắc thành `quá`), thay dấu cũ của từ, và bỏ đi khi nhấn lại, như Telex. Mỗi phím dấu chỉ hiện dấu đó trên một vòng tròn chấm (◌́ ◌̀ ◌̉ ◌̃ ◌̣: U+25CC và dấu kết hợp), lớn bằng chữ của phím chữ cái (`toneFontSize` trong look), và đọc tên dấu ("Sắc tone"). Phông của kit có vòng tròn chấm cùng điểm neo của các dấu trên nó, và atlas MSDF của phông đặt từng dấu lên vòng tròn, nên cả hai adapter đều vẽ dấu ở giữa phía trên vòng tròn và dấu chấm ở dưới; nếu dùng phông của riêng bạn, hãy kiểm tra nó có U+25CC.

<tv-preview name="component/keyboard/vietnamese"></tv-preview>

```tsx
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[vietnameseLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Ngôn ngữ khác

Một ngôn ngữ là một bố cục với chữ cái và dấu của nó, cùng một `locale` để viết hoa. `spanishLayout` có ñ, ¿ ¡ và các phím dấu ´ và ¨, đặt dấu lên chữ cái trước caret (`e` rồi ´ thành `é`); `germanLayout` là QWERTZ với ä ö ü ß. Đổi bố cục để đổi ngôn ngữ; focus ở lại phím nằm dưới vị trí cũ:

<tv-preview name="component/keyboard/locales"></tv-preview>

```tsx
import {
  germanLayout,
  spanishLayout,
  vietnameseLayout,
} from "@tv-ui/component/keyboard/layouts";

const languages = {
  English: qwertyLayout,
  Español: spanishLayout,
  Deutsch: germanLayout,
  "Tiếng Việt": vietnameseLayout,
};
const [language, setLanguage] = createSignal("Español");

<Keyboard
  size="sm"
  target={target}
  layouts={[languages[language()], symbolsLayout, symbolsMoreLayout]}
/>;
```

### Bố cục của riêng bạn

Một bố cục là một object: một `id`, một `name` (được đọc khi bàn phím chuyển sang nó) và các hàng phím `rows`. `chars("abc")` tạo một phím cho mỗi ký tự (chuỗi thứ hai là ký tự khi bấm Shift), và `actionKey(action, width, label, spoken)` tạo mọi phím khác. `width` của phím tính theo bề rộng phím:

<tv-preview name="component/keyboard/custom"></tv-preview>

```tsx
import { actionKey, chars, type KeyboardLayout } from "@tv-ui/component";

const hexLayout: KeyboardLayout = {
  id: "hex",
  name: "Hex color",
  rows: [
    chars("0123"),
    chars("4567"),
    chars("89ab", "89AB"),
    chars("cdef", "CDEF"),
    [
      actionKey({ type: "backspace" }, 2),
      actionKey({ type: "enter" }, 2, "Apply", "Apply"),
    ],
  ],
};

<Keyboard
  layouts={[hexLayout]}
  value={hex()}
  onValueChange={setHex}
  onSubmit={apply}
/>;
```

Hành động của một phím là một trong:

| Hành động | Tác dụng |
| --- | --- |
| `{ type: "char", text, shifted? }` | Gõ `text`; với Shift hoặc Caps lock thì gõ `shifted` (mặc định: `text` viết hoa theo `locale` của bố cục). |
| `{ type: "text", text }` | Gõ cả một đoạn: `".com"`, `"https://"`. |
| `{ type: "space" }`, `{ type: "backspace" }`, `{ type: "clear" }` | Một dấu cách; xóa ký tự trước caret (hoặc vùng chọn); xóa trống văn bản. |
| `{ type: "left" }`, `{ type: "right" }` | Di chuyển caret. |
| `{ type: "enter" }` | Done: gửi đi. |
| `{ type: "shift" }`, `{ type: "caps" }` | Một chữ hoa; chữ hoa cho tới khi nhấn lại. |
| `{ type: "layout", layout }` | Chuyển sang bố cục có id đó (bố cục đầu tiên, nếu không có). |
| `{ type: "mark", mark, tone? }` | Đặt một dấu kết hợp lên chữ cái trước caret, hoặc bỏ nó đi; với `tone`, một dấu thanh tiếng Việt trên nguyên âm theo chính tả. |
| `{ type: "spacer" }` | Một chỗ trống trong hàng: không nhận focus. |

### Focus đi theo vị trí

Up và Down tới phím ở hàng kế tiếp nằm dưới tâm phím đang focus; chỉ khi không có phím nào nằm dưới (một hàng ngắn hơn, được căn giữa) mới tới phím có tâm gần nhất. Không có gì được nhớ cho mỗi hàng. Ở đây mỗi phím có một vạch ở tâm. Từ phím cách rộng, Up tới `k`, phím nằm trên khoảng giữa của nó, bất kể focus đi xuống từ đâu. Left và Right ở trong hàng và, nếu không đặt `wrap`, để focus rời bàn phím ở hai đầu:

<tv-preview name="component/keyboard/focus"></tv-preview>

```tsx
const uneven: KeyboardLayout = {
  id: "uneven",
  name: "Uneven rows",
  rows: [
    chars("abcdef"),
    chars("ghij"),
    [
      actionKey({ type: "shift" }, 1.5),
      ...chars("k"),
      actionKey({ type: "backspace" }, 2),
    ],
    [actionKey({ type: "space" }, 4), ...chars("x")],
  ],
};

<Keyboard layouts={[uneven]} />;
```

### Kích thước

`size` lấy cỡ phím và cỡ chữ từ thang `sm`, `md` (mặc định) và `lg` của theme:

<tv-preview name="component/keyboard/sizes"></tv-preview>

```tsx
<List gap={48} align="end">
  <Keyboard size="sm" layouts={[pinLayout]} />
  <Keyboard layouts={[pinLayout]} />
  <Keyboard size="lg" layouts={[pinLayout]} />
</List>;
```

### Dùng riêng, với onKey

Không có `target`, bàn phím sửa `value` của riêng nó (`defaultValue`, `onValueChange`). `onInput` nhận văn bản mỗi phím gõ, và `onKey` nhận mọi phím trước: trả về `true` để tự xử lý một phím:

<tv-preview name="component/keyboard/standalone"></tv-preview>

```tsx
const [value, setValue] = createSignal("");

<Keyboard
  value={value()}
  onValueChange={setValue}
  onKey={(key) => console.log(key.action.type)}
/>;
```

## Props

Mọi prop của [Keyboard của base](/base/keyboard#props), với `look` lấy từ theme, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ phím và cỡ chữ theo thang của theme. |
| `focusStyle` | `"fill" \| "ring"` | `focus.buttons` của theme (`"fill"`) | Cách báo focus: `"fill"` đổi nền phím đang focus (kiểu `"filled"`) thành `colors.focus` với chữ màu `colors.focusForeground`; `"ring"` vẽ vòng `focus.ringWidth` màu `colors.ring` bên ngoài nó, sát mép (cách `focus.ringOffset` khi theme đặt). |
| `variant` | `"filled" \| "outline"` | `"filled"` | `"outline"`: phím không tô nền, viền `colors.border` và góc `radius.md`; phím đang focus được tô `colors.foreground` với chữ `colors.background`. Chữ của phím hành động lớn bằng chữ của phím ký tự. |
| `panel` | `boolean` | `true` | Vẽ các phím trên một tấm nền `colors.surface`. |
| `target` | `KeyboardTarget` | | Các Input nó gõ vào, từ `createKeyboardTarget()`. |
| `layouts` | `KeyboardLayout[]` | QWERTY và hai trang số | Các bố cục mà phím chuyển bố cục đổi qua lại. |
| `layout`, `defaultLayout` | `string` | bố cục đầu tiên | Id của bố cục đang hiện, controlled hoặc ban đầu. |
| `onLayoutChange` | `(id: string) => void` | | Một phím chuyển bố cục được nhấn. |
| `value`, `defaultValue` | `string` | | Giá trị riêng, khi không có `target`. |
| `onValueChange` | `(value: string) => void` | | Mỗi lần giá trị riêng thay đổi. |
| `onKey` | `(key: KeyboardKey) => boolean \| void` | | Mọi phím được nhấn, trước tiên; `true` là tự xử lý. |
| `onInput` | `(text: string) => void` | | Văn bản một phím gõ. |
| `onSubmit` | `(value: string) => void` | | Done, kèm giá trị. |
| `onKeyDown` | `(event: HostKeyEvent) => boolean \| void` | | Mọi phím gửi tới khi một phím có focus, trước khi các phím mũi tên di chuyển. Trả về `true` để giữ phím đó (Back để rời màn hình, chữ gõ từ bàn phím thật). |
| `wrap` | `boolean` | `false` | Left và Right đi vòng trong hàng. |
| `autofocus` | `boolean` | `false` | Focus phím đầu tiên khi mount. |
| `disabled` | `boolean` | `false` | Các phím bỏ qua OK và con trỏ, bị làm mờ. |
| `look` | `KeyboardLook` | từ theme | Ghi đè giao diện các phím. |
| `renderKey` | `(key: KeyboardKeyState) => Element` | | Vẽ bên trong một phím. |
| `keyIcon` | `KeyIconRenderer` | của bố cục, nếu không thì không có | Vẽ icon của các phím: `keyIcon` từ `@tv-ui/component/keyboard/icons`. `alphanumericGridLayout` tự mang hàm vẽ của nó; xem [Phím có icon](/base/keyboard#phím-có-icon). |
| `control` | `(control: KeyboardControl) => void` | | Gọi một lần lúc gắn với `focusRow(y, side)`: focus phím đầu (`"start"`) hoặc cuối (`"end"`) của hàng gần độ cao `y` của stage nhất, để phím Left từ nội dung cạnh bàn phím về đúng độ cao. Trả `false` khi adapter không có `bounds` (extension `overlay`). Đọc một lần. |

`keyboardLook(theme, size, variant)` trả về giao diện bàn phím đang dùng, để bắt đầu một giao diện của riêng bạn. `createKeyboardTarget()`, `chars`, `actionKey`, `layoutKey`, `bottomRow`, `qwertyLayout`, `symbolsLayout`, `symbolsMoreLayout` và `defaultKeyboardLayouts` cũng được export.

Các bố cục opt-in nằm trong `@tv-ui/component/keyboard/layouts`: `alphabetLayout`, `alphanumericGridLayout`, `numericLayout`, `pinLayout`, `phoneLayout`, `emailLayout`, `urlLayout`, `searchLayout`, `vietnameseLayout`, `spanishLayout`, `germanLayout`, và của bàn phím TV gọn: `compactLayout`, `compactVietnameseLayout`, `compactAccentsLayout` và `compactSymbolsLayout` (theo bộ: `compactLayouts`, `compactVietnameseLayouts`). Ứng dụng chỉ mang theo những bố cục nó import.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| idle | Phím ký tự `colors.muted`, phím khác `colors.secondary`, chữ `colors.foreground`, góc `radius.sm`. |
| active | Done, và Shift hoặc Caps lock khi bật: `colors.primary` với chữ `colors.primaryForeground`. |
| `$focus` | Nền `colors.focus`, chữ `colors.focusForeground` (`"filled"`); với `focusStyle="ring"`, vòng `focus.ringWidth` màu `colors.ring` bên ngoài phím. Không phóng to: kích thước giữ nguyên nên không có gì xung quanh dịch chuyển. Theme có `focus.scale` lớn hơn 1 sẽ làm nó to lên ([Theme](/components/theme)). |
| outline idle | `variant="outline"`: không tô nền, viền 2 px `colors.border`, góc `radius.md`, chữ và icon `colors.foreground`. |
| outline `$focus` | Nền và viền `colors.foreground`, chữ và icon `colors.background`; không phóng to trừ khi `focus.scale` của theme lớn hơn 1. |
| `$disabled` | Độ mờ 40%. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Phím ở hàng trên hoặc dưới nằm dưới tâm phím đang focus, hoặc nếu không có thì phím có tâm gần nhất. Trên đường giữa hai phím thì chọn phím chồng lên phím đang focus nhiều hơn, rồi phím bên phải. Quá hàng trên cùng hoặc dưới cùng, focus rời bàn phím (tới Input phía trên trong một list dọc). |
| **Left** / **Right** | Phím kế tiếp trong hàng. Ở cuối hàng focus rời bàn phím, hoặc với `wrap` thì đi tiếp từ đầu kia. |
| **OK** / Enter | Nhấn phím đang focus. |
| **Back** / Escape | Không bị giữ lại: nó đi tiếp tới màn hình. |

Sau một phím chuyển bố cục, focus tới phím của bố cục mới nằm dưới tâm phím vừa nhấn (nếu không có thì phím gần nhất), nên `?123` và `ABC` nằm đúng chỗ nhau. Shift chỉ đổi nhãn; focus không di chuyển.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), dáng của phím có focus cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, rê chuột lên một phím sẽ đánh dấu nó và click sẽ chuyển focus tới nó và nhấn nó, như OK. Các phím mũi tên đi tiếp từ phím đang có focus, không phải phím dưới con trỏ.

## Trợ năng

Mỗi phím được đọc khi nhận focus: ký tự của nó (`"a"`, hoặc `"A"` khi bật Shift), hoặc tên của nó (`"Space"`, `"Delete"`, `"Done"`, `"Move left"`, `"Numbers and symbols"`). Shift và Caps lock thêm trạng thái, `"Shift, on"`, và đọc lại khi được nhấn. Khi đổi bố cục, tên bố cục mới được đọc (`"Letters"`, `"More symbols"`). Input được gắn đọc giá trị của nó như thường khi có focus.

## Adapter

Chỉ cần `Focusable` với `autofocus`, `onKeyDown` và `useFocus`, mà adapter nào cũng có. Không cần extension, trừ các icon của `alphanumericGridLayout`, được vẽ qua module image của adapter như mọi [Icon](/components/icon).

## Theme token

`colors.surface` (tấm nền), `muted`, `secondary`, `primary`, `primaryForeground`, `foreground`, `ring`, và với `variant="outline"` thêm `border` và `background`; `typography.fontFamily`, `sm`/`md`/`lg` (cỡ phím và chữ; phím hành động nhỏ hơn một bậc, hoặc bằng nhau với `variant="outline"`; phím dấu thanh nhỏ hơn thêm một bậc, dưới `sm` thì bớt đi `md` trừ `sm`); `spacing.sm` (đệm phím, đệm tấm nền), `xs` (khoảng cách); `radius.sm` (phím; `md` với `variant="outline"`), `md` (tấm nền); `focus.scale`, `focus.ringWidth`; `motion.duration`, `motion.easing`.
