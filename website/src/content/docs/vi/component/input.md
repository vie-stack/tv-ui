---
title: Input
description: Ô nhập văn bản có style, với nhãn, chữ hướng dẫn và báo lỗi, các nút và định dạng.
group: Component
order: 25
---

`Input` là một ô nhập văn bản có khung dành cho biểu mẫu, tìm kiếm và màn hình đăng nhập: nhãn ở trên, văn bản trong một khung có kích thước lấy từ theme, và chữ hướng dẫn, lỗi hoặc bộ đếm ký tự ở dưới. Nó nhận văn bản từ các phím của remote, bàn phím, bàn phím ảo của nền tảng, chuột và cảm ứng. Nút xóa, nút Show / Hide cho mật khẩu, chỉ báo đang tải, tiền tố và hậu tố, kiểm tra hợp lệ, định dạng nhập và nhiều dòng đều có sẵn. Nó được xây dựng trên [Input](/base/input) của base.

Trên TV, ô nhập trước hết là một điểm dừng focus như mọi điểm khác: các phím D-pad đi qua nó. **Enter** (hoặc một cú click, hay một cú chạm) bắt đầu chỉnh sửa; khung tối đi và con trỏ nhập (caret) hiện ra. **Back** hoặc **Escape** kết thúc chỉnh sửa và trả D-pad lại cho việc điều hướng.

## Import

```tsx
import { Input } from "@tv-ui/component";
```

Các menu chỉnh sửa là module tùy chọn, theo giao diện của theme; ứng dụng không import chúng thì không phải mang chúng theo:

```tsx
import { contextMenu } from "@tv-ui/component/input/context-menu";
import { touchMenu } from "@tv-ui/component/input/touch-menu";
import { tokens, TokenText } from "@tv-ui/component/input/tokens";
// The theme's look for a menu of your own built on the base EditMenu:
import { editMenuLook } from "@tv-ui/component/input/edit-menu";
```

## Cách dùng

<tv-preview name="component/input/usage"></tv-preview>

```tsx
<Input autofocus label="Name" placeholder="Enter your name" />;
```

### Giá trị mặc định

Ở dạng uncontrolled, ô nhập tự giữ giá trị của nó và bắt đầu từ `defaultValue`:

<tv-preview name="component/input/defaultValue"></tv-preview>

```tsx
<Input label="Name" defaultValue="Ada Lovelace" />;
```

### Controlled

Nơi sở hữu giữ giá trị và cập nhật nó từ `onValueChange`:

<tv-preview name="component/input/controlled"></tv-preview>

```tsx
const [name, setName] = createSignal("Grace");

<Box direction="column" gap={24}>
  <Input label="Profile name" value={name()} onValueChange={setName} />
  <Text>{`Hello, ${name() || "stranger"}!`}</Text>
</Box>;
```

### Kích thước

`size` chọn cỡ chữ và chiều cao ô nhập từ thang chữ `sm`, `md` và `lg` của theme:

<tv-preview name="component/input/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input size="sm" width={560} placeholder="Small" />
  <Input size="md" width={560} placeholder="Medium (default)" />
  <Input size="lg" width={560} placeholder="Large" />
</List>;
```

### Tiền tố và hậu tố

`prefix` và `suffix` nằm trong khung, trước và sau văn bản. Một chuỗi được vẽ bằng màu nhạt (một giao thức, một đơn vị); phần tử bất kỳ cũng dùng được, ví dụ một biểu tượng:

<tv-preview name="component/input/adornments"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input placeholder="Search movies and shows" prefix={<SearchIcon />} />
  <Input label="Website" prefix="https://" placeholder="example.com" />
  <Input label="Weight" defaultValue="72" suffix="kg" width={360} />
</List>;
```

### Nút xóa

`clearable` thêm một nút × khi ô nhập có giá trị. Remote tới được nút này bằng Right từ ô nhập; bấm nó sẽ xóa trống ô nhập và trả focus lại cho ô:

<tv-preview name="component/input/clearable"></tv-preview>

```tsx
<Input
  clearable
  label="Search"
  defaultValue="The Expanse"
  prefix={<SearchIcon />}
/>;
```

Để xóa bằng remote mà không rời ô nhập, dùng `clearOnEscape`: khi đang chỉnh sửa, Back hoặc Escape lần đầu xóa giá trị, lần bấm thứ hai kết thúc chỉnh sửa.

<tv-preview name="component/input/clearOnEscape"></tv-preview>

```tsx
<Input clearOnEscape label="Search" defaultValue="Press Enter, then Escape" />;
```

### Mật khẩu

`masked` vẽ mọi ký tự thành dấu chấm và yêu cầu nền tảng hiện bàn phím mật khẩu. Sao chép và cắt bị từ chối. `revealable` thêm nút Show / Hide sau văn bản:

<tv-preview name="component/input/password"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input label="Wi-Fi password" masked revealable defaultValue="password123" />
  <Input
    label="PIN"
    masked
    placeholder="4 digits"
    maxLength={4}
    pattern={/^\d*$/}
    width={360}
  />
</List>;
```

### Chỉ đọc và vô hiệu hóa

Ô chỉ đọc vẫn nhận focus, caret và vùng chọn, có thể sao chép, nhưng từ chối mọi chỉnh sửa. Ô bị vô hiệu hóa bị làm mờ và bị bỏ qua khi điều hướng và với con trỏ:

<tv-preview name="component/input/states"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input label="Account ID (read-only)" readOnly defaultValue="TV-4821-0093" />
  <Input label="Email (disabled)" disabled defaultValue="ada@example.com" />
</List>;
```

### Kiểm tra hợp lệ

`error` tô khung bằng màu destructive; nếu là chuỗi, nó hiện ở dưới thay cho `description` và được đọc lên. `pattern` và `allow` từ chối một chỉnh sửa làm giá trị không hợp lệ, nên chỉnh sửa đó không bao giờ tới `onValueChange`:

<tv-preview name="component/input/validation"></tv-preview>

```tsx
const [email, setEmail] = createSignal("ada@");
const valid = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email());

<List orientation="vertical" gap={24}>
  <Input
    label="Email"
    value={email()}
    onValueChange={setEmail}
    error={valid() ? undefined : "Enter an email like name@example.com"}
  />
  <Input
    label="Amount"
    description="Numbers only: other keys are refused"
    allow={(v) => v === "" || /^\d*\.?\d*$/.test(v)}
  />
  <Input
    label="Username"
    description="Letters and digits"
    pattern={/^[a-zA-Z0-9]*$/}
  />
</List>;
```

### Độ dài tối đa và bộ đếm

`maxLength` cắt văn bản gõ vào và dán vào cho vừa. `showCount` hiện số ký tự ở dưới, `12/20` khi có giới hạn, và đổi sang màu destructive khi chạm giới hạn:

<tv-preview name="component/input/maxLength"></tv-preview>

```tsx
<Input
  label="Profile name"
  maxLength={20}
  showCount
  defaultValue="Living room TV"
/>;
```

### Định dạng nhập

`format` định hình giá trị ngay khi gõ. Một chuỗi mẫu đặt một chữ số ở mỗi `9`, một chữ cái ở mỗi `A` (viết hoa) và một chữ cái hoặc chữ số ở mỗi `*`; các ký tự khác được chèn sẵn cho bạn. Định dạng số nhóm hàng nghìn và giới hạn số chữ số thập phân. `onValueChange` nhận giá trị như đang hiển thị và, ở tham số thứ hai, giá trị không có định dạng:

<tv-preview name="component/input/formats"></tv-preview>

```tsx
const [amount, setAmount] = createSignal("");

<List orientation="vertical" gap={24}>
  <Input label="Phone" format="(999) 999-9999" placeholder="(555) 123-4567" />
  <Input
    label="Activation code"
    format="AAA-999"
    placeholder="ABC-123"
    width={360}
  />
  <Input
    label="Amount"
    format={{ type: "number", decimals: 2 }}
    prefix="$"
    onValueChange={(_, raw) => setAmount(raw)}
    description={`Number(value): ${amount() ? Number(amount()) : "-"}`}
  />
</List>;
```

Định dạng cũng chọn bàn phím ảo: bàn phím số cho mẫu gồm các `9`, bàn phím thập phân cho số có phần thập phân. Đặt `inputMode` để tự chọn.

### Tiền tệ

Một số tiền là một định dạng số với các dấu của ngôn ngữ, và ký hiệu tiền tệ làm tiền tố hoặc hậu tố. Trong tiếng Anh, `$` đứng trước số tiền, `,` ngăn cách hàng nghìn và `.` đứng trước hai chữ số thập phân; trong tiếng Việt, đơn vị tiền đứng sau (`VND`, hoặc `₫` khi font của ứng dụng có ký tự này), `.` ngăn cách hàng nghìn và không có phần thập phân (dấu `,` sẽ đánh dấu phần đó). Đối số thứ hai của `onValueChange` là số tiền sẵn sàng cho `Number()` trong cả hai trường hợp:

<tv-preview name="component/input/currency"></tv-preview>

```tsx
const [usd, setUsd] = createSignal("");
const [vnd, setVnd] = createSignal("");

<List orientation="vertical" gap={24}>
  <Input
    label="Price (en)"
    prefix="$"
    format={{ type: "number", separator: ",", decimal: ".", decimals: 2 }}
    defaultValue="1,234.50"
    inputMode="decimal"
    onValueChange={(_, raw) => setUsd(raw)}
    description={`Number: ${usd() || "1234.5"}`}
  />
  <Input
    label="Price (vi)"
    suffix="VND"
    format={{ type: "number", separator: ".", decimal: ",", decimals: 0 }}
    defaultValue="1.250.000"
    inputMode="numeric"
    onValueChange={(_, raw) => setVnd(raw)}
    description={`Number: ${vnd() || "1250000"}`}
  />
</List>;
```

### Menu chuột phải

`contextMenu()` từ `@tv-ui/component/input/context-menu` cho ô nhập một menu khi nhấp chuột phải, vẽ theo theme: Cut, Copy, Paste và Select all, chỉ những mục áp dụng được (ô chỉ đọc có Copy và Select all, ô bị che không bao giờ có Cut hay Copy). Nhấp phải bên ngoài vùng chọn thì caret chuyển tới đó; bên trong thì vùng chọn được giữ nguyên. Remote di chuyển trong menu và OK để chọn; Back, Escape hoặc một cú nhấp chỗ khác sẽ đóng nó. Phím ContextMenu và Shift+F10 mở menu tại caret:

<tv-preview name="component/input/contextMenuUsage"></tv-preview>

```tsx
import { contextMenu } from "@tv-ui/component/input/context-menu";

<List orientation="vertical" gap={24}>
  <Input
    label="Title"
    defaultValue="Right-click the text"
    extensions={[contextMenu()]}
  />
  <Input
    label="Wi-Fi password"
    masked
    defaultValue="password123"
    extensions={[contextMenu()]}
  />
</List>;
```

Các mục của riêng bạn đứng trước các mục có sẵn, với ký tự dưới con trỏ là `index`. `labels` dịch các mục có sẵn, `look` ghi đè một phần giao diện của theme, `onOpen` trả về `true` thay menu bằng menu của bạn, và `enabled: false` tắt menu (tất cả như ở [Input base](/base/input#menu-chuột-phải)):

<tv-preview name="component/input/contextMenuItems"></tv-preview>

```tsx
const [found, setFound] = createSignal("");

<Box direction="column" gap={24}>
  <Input
    label="Search"
    defaultValue="Blade Runner 2049"
    extensions={[
      contextMenu({
        items: ({ field, index }) => [
          {
            id: "word",
            label: "Search this word",
            onSelect: () => {
              const v = field.value();
              const start = v.lastIndexOf(" ", index - 1) + 1;
              const end = v.indexOf(" ", index);
              setFound(v.slice(start, end < 0 ? v.length : end));
            },
          },
        ],
      }),
    ]}
  />
  <Text>{found() ? `Searching for "${found()}"` : "Right-click a word"}</Text>
</Box>;
```

### Menu chỉnh sửa khi chạm

`touchMenu()` từ `@tv-ui/component/input/touch-menu` hiện cùng menu đó dưới dạng một thanh phía trên vùng chọn bằng cảm ứng khi nhấc ngón tay sau lần nhấn giữ: Cut, Copy, Paste và Select all trên một từ, Paste và Select all trên khoảng trắng hoặc ô trống. Thanh tạm lánh đi khi kéo tay nắm hoặc cuộn trang, rồi quay lại phía trên vùng chọn, và chạm vào vùng chọn sẽ gọi nó lại. Thanh biến mất cùng các tay nắm khi một phím, việc gõ hoặc một lần chạm chỗ khác thay đổi vùng chọn. Dùng cả hai menu cùng lúc:

<tv-preview name="component/input/menus"></tv-preview>

```tsx
import { contextMenu } from "@tv-ui/component/input/context-menu";
import { touchMenu } from "@tv-ui/component/input/touch-menu";

<Input
  label="Title"
  defaultValue="Long-press or right-click"
  extensions={[contextMenu(), touchMenu()]}
/>;
```

Các menu cần lớp overlay, nhấp chuột phải và clipboard của adapter; xem [Adapter](#adapter).

### Dán ảnh và tệp

`onPaste` nhận văn bản được dán và, nếu adapter có chuyển, các tệp được dán trong `data.files` (`name`, `type`, `size`, và đối tượng riêng của nền tảng trong `data`). Trả về `true` để nhận lần dán, khi đó không gì được chèn:

<tv-preview name="component/input/pasteFiles"></tv-preview>

```tsx
const [files, setFiles] = createSignal<string[]>([]);

<Box direction="column" gap={24}>
  <Input
    label="Message"
    placeholder="Paste text, an image or a file"
    onPaste={(_, data) => {
      if (!data?.files.length) return;
      setFiles(
        data.files.map((f) => `${f.name}, ${Math.ceil(f.size / 1024)} KB`),
      );
      return true;
    }}
  />
  <Text>
    {files().length ? `Attached: ${files().join("; ")}` : "No attachments"}
  </Text>
</Box>;
```

Những nền tảng nào chuyển tệp được ghi ở trang [Input base](/base/input#adapter): trình duyệt trên máy tính có, trình duyệt TV thì không.

### Nhấp nháy con trỏ

`caret.blink` của theme đặt con trỏ cho mọi Input trong ứng dụng: số mili giây mỗi pha nhấp nháy, hoặc `false` để con trỏ đứng yên. Ô đang có focus và đang chỉnh sửa cũng theo thay đổi ngay lập tức. `caretBlink` riêng của một ô được ưu tiên hơn theme:

<tv-preview name="component/input/caretBlink"></tv-preview>

```tsx
const theme = useTheme();

<ThemeProvider theme={{ ...theme, caret: { blink: false } }}>
  <List orientation="vertical" gap={24}>
    <Input label="Steady, from the theme" defaultValue="caret.blink is false" />
    <Input
      label="Its own blink"
      caretBlink={250}
      defaultValue="caretBlink={250} wins"
    />
  </List>
</ThemeProvider>;
```

### Token nội dòng

`tokens()` từ `@tv-ui/component/input/tokens` đặt các token nguyên khối vào văn bản, vẽ thành chip theo theme: một người sau `@`, một tài liệu sau `#`. Với caret, vùng chọn và Backspace, mỗi token là một khối. Gợi ý mở ra khi truy vấn được gõ (Lên, Xuống, Enter; nhấp hoặc chạm). Các phím mũi tên chọn một chip trước khi bước qua nó: OK khi đó kích hoạt nó (`onActivate`), và nhấp vào chip cũng vậy. `preview` của nó hiện phía trên khi nó đang được chọn hoặc nằm dưới con trỏ. Xem [Input base](/base/input#token-nội-dòng) để biết mọi tùy chọn, `derive` (tạo token từ văn bản được gõ) và những ô nào chứa được token (không phải ô bị che, có định dạng hoặc có pattern):

<tv-preview name="component/input/tokensUsage"></tv-preview>

```tsx
import {
  createTokenTable,
  tokens,
  type TextToken,
} from "@tv-ui/component/input/tokens";

const find = (list: TextToken[]) => (q: string) =>
  list.filter((t) => t.label.toLowerCase().includes(q.toLowerCase()));
const table = createTokenTable();
const [opened, setOpened] = createSignal("");

<Box direction="column" gap={24}>
  <Input
    width={900}
    label="Message"
    description="@ for a person, # for a document"
    defaultValue={`Ask ${table.charFor(team[2]!)} about ${table.charFor(docs[0]!)} `}
    extensions={[
      tokens({
        table,
        triggers: [
          { char: "@", suggest: find(team) },
          { char: "#", suggest: find(docs) },
        ],
        onActivate: (token) => setOpened(token.label),
        preview: (token) =>
          token.kind === "doc"
            ? `Document: ${token.label}`
            : `${token.label}, engineer`,
      }),
    ]}
  />
  <Text>
    {opened()
      ? `Opened ${opened()}`
      : "Select a chip with the arrows and press OK, or click it"}
  </Text>
</Box>;
```

Lưu bản nháp bằng `toMarkup` (hoặc `toSegments`, giữ cả `data` của mỗi token) và khôi phục bằng `fromMarkup`. Giá trị đã gửi giữ nguyên token khi dùng cùng bảng, và `TokenText` hiển thị nó bên ngoài ô nhập, theo kiểu chữ của theme (`size`, như của Input):

<tv-preview name="component/input/tokensSaved"></tv-preview>

```tsx
import {
  TokenText,
  createTokenTable,
  fromMarkup,
  toMarkup,
  tokens,
} from "@tv-ui/component/input/tokens";

const table = createTokenTable();
const [draft, setDraft] = createSignal(
  fromMarkup("Thanks @[Alan Turing](person:2)! ", table),
);
const [sent, setSent] = createSignal<string[]>([]);

<Box direction="column" gap={24}>
  <Input
    width={900}
    label="Reply"
    value={draft()}
    onValueChange={setDraft}
    onSubmit={(value) => {
      setSent((list) => [...list, value]);
      setDraft("");
    }}
    extensions={[tokens({ table, triggers: [{ suggest: find(team) }] })]}
  />
  <Text>{`Saved: ${toMarkup(draft(), table) || "(empty)"}`}</Text>
  <For each={sent()}>
    {(message) => <TokenText value={message} table={table} size="sm" />}
  </For>
</Box>;
```

`tokenLook(theme)` cho giao diện theo theme để bạn tự vẽ chip: `colors.secondary` và `secondaryForeground` cho chip, `colors.ring` khi được chọn, và thẻ nền surface của các menu cho phần gợi ý và phần xem trước.

### Nhiều dòng

`multiline` tạo một vùng văn bản: Enter xuống dòng, Up và Down di chuyển giữa các dòng, và văn bản tự ngắt dòng theo độ rộng của ô. Nó hiện `rows` dòng và lớn dần theo văn bản tới `maxRows`, sau đó cuộn. Ctrl+Enter gửi đi.

<tv-preview name="component/input/multiline"></tv-preview>

```tsx
<Input
  multiline
  rows={2}
  maxRows={4}
  width={900}
  label="Message"
  description="Grows to four lines, then scrolls"
  defaultValue="Enter breaks the line. Back or Escape ends editing."
/>;
```

### Đang tải

`loading` hiện các chấm nhấp nháy sau văn bản và thêm "loading" vào lời đọc, ví dụ khi kết quả tìm kiếm đang tải:

<tv-preview name="component/input/loading"></tv-preview>

```tsx
<Input loading label="Search" defaultValue="Star" prefix={<SearchIcon />} />;
```

### Sự kiện

`onFocusChange`, `onEditingChange`, `onValueChange` và `onSubmit` báo những gì ô nhập làm:

<tv-preview name="component/input/events"></tv-preview>

```tsx
<Input
  label="Events"
  placeholder="Type, then press Enter"
  onFocusChange={(f) => add(f ? "focus" : "blur")}
  onEditingChange={(e) => add(e ? "editing started" : "editing ended")}
  onValueChange={(v) => add(`change: ${v}`)}
  onSubmit={(v) => add(`submit: ${v}`)}
/>;
```

### Tìm kiếm có gợi ý

Đặt ô nhập và các gợi ý trong một [List](/components/list) dọc: khi đã kết thúc chỉnh sửa, Down chuyển từ ô nhập tới gợi ý đầu tiên. Bấm một gợi ý sẽ điền nó vào ô và trả focus lại cho ô bằng [`useFocus`](/base/host#dịch-vụ):

<tv-preview name="component/input/suggestions"></tv-preview>

```tsx
const focus = useFocus();
let input!: HostNode;
const [query, setQuery] = createSignal("");
const matches = () =>
  titles
    .filter((t) => query() && t.toLowerCase().includes(query().toLowerCase()))
    .slice(0, 4);

<List orientation="vertical" gap={8}>
  <Input
    ref={(node) => (input = node)}
    label="Search titles"
    value={query()}
    onValueChange={setQuery}
    prefix={<SearchIcon />}
  />
  <For each={matches()}>
    {(title) => (
      <Button
        variant="ghost"
        size="sm"
        onPress={() => {
          setQuery(title);
          focus(input);
        }}
      >
        {title}
      </Button>
    )}
  </For>
</List>;
```

### Một biểu mẫu

Các ô nhập trong một List dọc: Up và Down di chuyển giữa chúng khi không chỉnh sửa, và Enter ở nút cuối gửi biểu mẫu:

<tv-preview name="component/input/form"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input label="Name" value={name()} onValueChange={setName} />
  <Input
    label="Email"
    value={email()}
    onValueChange={setEmail}
    inputMode="email"
  />
  <Button onPress={send}>Send</Button>
</List>;
```

### Khung của riêng bạn

`appearance={false}` bỏ nền, viền và padding của khung, để bạn tự tạo giao diện quanh ô nhập:

<tv-preview name="component/input/appearance"></tv-preview>

```tsx
const [focused, setFocused] = createSignal(false);

<Box direction="column" width={640}>
  <Input
    appearance={false}
    placeholder="A field with no frame"
    onFocusChange={setFocused}
  />
  <Box
    width={640}
    height={focused() ? 4 : 2}
    color={focused() ? theme.colors.ring : theme.colors.border}
  />
</Box>;
```

## Props

Nhận mọi prop của [Input của base](/base/input) trừ các prop về giao diện (`fontFamily`, `fontSize`, `lineHeight`, các màu, `caretWidth`, `maskChar`, `style`, `padding`, `height` và `invalid`), vốn lấy từ theme. Các prop chính và phần bổ sung có style:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `label` | `string` | | Chữ phía trên ô nhập, cũng được đọc lên. Một dòng, cắt bằng `…` theo bề rộng của ô khi dài hơn. |
| `placeholder` | `string` | | Hiện bằng màu nhạt khi giá trị trống. |
| `value` | `string` | | Giá trị controlled. |
| `defaultValue` | `string` | `""` | Giá trị ban đầu khi uncontrolled. |
| `onValueChange` | `(value: string, unformatted: string) => void` | | Được gọi mỗi lần chỉnh sửa; khi có `format`, tham số thứ hai là giá trị không có định dạng. |
| `onSubmit` | `(value: string) => void` | | Enter khi đang chỉnh sửa một dòng; sau đó kết thúc chỉnh sửa. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ và chiều cao ô nhập từ theme. |
| `width` | `number` | `640` | Độ rộng của ô nhập và phần chữ quanh nó. |
| `description` | `string` | | Chữ hướng dẫn dưới ô nhập, cũng được đọc lên. |
| `error` | `string \| boolean` | | Đánh dấu giá trị không hợp lệ: khung màu destructive, và thông báo (khi là chuỗi) ở dưới thay cho `description`. |
| `prefix`, `suffix` | `Element \| string` | | Trong khung, trước và sau văn bản. Chuỗi được vẽ bằng màu nhạt. |
| `clearable` | `boolean` | `false` | Nút xóa khi có giá trị. |
| `masked` | `boolean` | `false` | Vẽ dấu chấm thay cho các ký tự (mật khẩu). |
| `revealable` | `boolean` | `false` | Cùng với `masked`: nút Show / Hide. |
| `loading` | `boolean` | `false` | Các chấm nhấp nháy sau văn bản, được đọc là "loading". |
| `showCount` | `boolean` | `false` | Số ký tự ở dưới: `n/maxLength`, hoặc `n`. |
| `maxLength` | `number` | | Tối đa bấy nhiêu ký tự. |
| `pattern` | `RegExp` | | Mọi giá trị phải khớp với nó; hãy kiểm tra cả giá trị: `/^\d*$/`. |
| `allow` | `(value: string) => boolean` | | Một chỉnh sửa làm nó trả về false sẽ bị từ chối. |
| `format` | `string \| NumberFormat` | | Định hình giá trị khi gõ; xem [Định dạng nhập](#định-dạng-nhập). |
| `inputMode` | `"text" \| "numeric" \| "decimal" \| "email" \| "tel" \| "url" \| "search"` | theo `format` | Bàn phím ảo cần yêu cầu. |
| `multiline` | `boolean` | `false` | Nhiều dòng. |
| `rows`, `maxRows` | `number` | `3`, `rows` | Số dòng một ô nhiều dòng hiện, và nó lớn tới đâu. |
| `readOnly` | `boolean` | `false` | Có focus, caret và vùng chọn, không chỉnh sửa. |
| `disabled` | `boolean` | `false` | Độ mờ đục 40%, không focus, không chỉnh sửa, ngoài tầm với của con trỏ. |
| `clearOnEscape` | `boolean` | `false` | Back hoặc Escape xóa giá trị trước khi kết thúc chỉnh sửa. |
| `appearance` | `boolean` | `true` | `false` bỏ khung. |
| `autofocus` | `boolean` | `false` | Nhận focus khi được mount. |
| `onFocusChange` | `(focused: boolean) => void` | | Focus vào hoặc rời ô nhập. |
| `onEditingChange` | `(editing: boolean) => void` | | Bắt đầu hoặc kết thúc chỉnh sửa. |
| `onPaste` | `(text: string, data?: HostPasteData) => boolean \| void` | | Văn bản được dán, trước khi chèn; trả về `true` để không chèn gì. `data.files` chứa ảnh và tệp được dán; xem [Dán ảnh và tệp](#dán-ảnh-và-tệp). |
| `caretBlink` | `number \| false` | `caret.blink` của theme, nếu không thì `500` | Số mili giây mỗi pha nhấp nháy của con trỏ, hoặc `false` để con trỏ đứng yên. |
| `extensions` | `TextFieldExtension[]` | | Tính năng tùy chọn: `contextMenu()`, `touchMenu()`, `tokens()`. |
| `fieldRef` | `(field: TextField) => void` | | Trạng thái và thao tác của ô nhập; xem [`createTextField`](/base/input#createtextfieldprops-view-options). |

`NumberFormat` là `{ type: "number", separator?: string, decimal?: string, decimals?: number, negative?: boolean }`, mặc định là `","` giữa các hàng nghìn, `"."` trước phần thập phân, không có phần thập phân và không có dấu trừ.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| bình thường | Khung nền `colors.surface`, viền 2px `colors.border`. |
| có focus | Viền dày `focus.ringWidth` màu `colors.ring`, kể cả khi một trong các nút của ô nhập đang có focus. |
| đang chỉnh sửa | Khung nền `colors.background`, caret nhấp nháy rộng `caret.width` (3), màu `caret.color` (`colors.ring`), vùng chọn được tô `colors.ring` ở mức 40%. |
| lỗi | Viền `colors.destructive`, thông báo bên dưới màu `colors.destructive`. |
| chỉ đọc | Như bình thường; khi chỉnh sửa có caret và vùng chọn nhưng từ chối thay đổi. |
| vô hiệu hóa | Độ mờ đục 40%. |

## Focus và phím remote

Khi ô nhập có focus nhưng chưa chỉnh sửa, các phím mũi tên di chuyển focus như thường.

| Phím | Không chỉnh sửa | Đang chỉnh sửa |
| --- | --- | --- |
| **Enter** / OK | Bắt đầu chỉnh sửa, caret ở cuối. | Một dòng: gọi `onSubmit` và kết thúc chỉnh sửa. Nhiều dòng: xuống dòng (Ctrl+Enter gửi đi). |
| **Back** / **Escape** | Chuyển cho ứng dụng (đóng một màn hình). | Kết thúc chỉnh sửa và giữ giá trị; với `clearOnEscape`, xóa giá trị trước. |
| **Left** / **Right** | Di chuyển focus. | Di chuyển caret; ở đầu hoặc cuối thì đứng yên. |
| **Up** / **Down** | Di chuyển focus. | Một dòng: di chuyển focus (kết thúc chỉnh sửa). Nhiều dòng: di chuyển giữa các dòng, và vượt qua dòng đầu hoặc cuối thì di chuyển focus. |
| Một ký tự | Bắt đầu chỉnh sửa và gõ ký tự đó. | Gõ ký tự đó thay cho vùng chọn. |
| **Backspace** / **Delete** | | Xóa trước / sau caret, hoặc xóa vùng chọn. |

Bàn phím có thêm các phím chỉnh sửa quen thuộc: Shift với các mũi tên để chọn; Ctrl (hoặc Alt) để di chuyển và xóa theo từ; Home và End tới hai đầu dòng, Ctrl+Home và Ctrl+End tới hai đầu giá trị; Ctrl+A chọn tất cả; Ctrl+Z hoàn tác, Ctrl+Y hoặc Ctrl+Shift+Z làm lại; Ctrl+C, Ctrl+X và Ctrl+V sao chép, cắt và dán. Trên Mac, Cmd thay cho Ctrl và Cmd với các mũi tên tới hai đầu.

Chỉnh sửa sẽ mở phần nhập văn bản của nền tảng, nên bàn phím ảo của TV hay điện thoại hiện lên, và bộ gõ cho các ngôn ngữ như tiếng Việt, tiếng Trung hay tiếng Hàn soạn chữ ngay trong ô nhập.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), viền focus của ô (đường viền màu `colors.ring`) cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** đổi viền khung sang `colors.mutedForeground`, cùng độ rộng (với tiện ích `hover` của adapter); focus vẫn ở chỗ cũ.
- **Click** focus ô nhập, bắt đầu chỉnh sửa và đặt caret dưới con trỏ.
- **Kéo** chọn từ chỗ nhấn tới con trỏ; ô một dòng cuộn theo khi lần kéo vượt qua mép của nó.
- **Shift+click** mở rộng vùng chọn tới con trỏ.
- **Double click** chọn một từ (cả giá trị với ô bị che), và kéo từ đó mở rộng theo từng từ trọn vẹn; **triple click** chọn tất cả.
- **Các nút** (xóa, Show / Hide) nhận hover và click như mọi nút.
- **Nhấp chuột phải**, với `contextMenu()`: menu chỉnh sửa tại con trỏ.
- **Bị vô hiệu hóa:** ô bị vô hiệu hóa bỏ qua hover, click và chạm.

## Cảm ứng và vùng chọn

Trên điện thoại hoặc màn hình cảm ứng:

- **Chạm** focus ô nhập, bắt đầu chỉnh sửa với caret dưới ngón tay và mở bàn phím ảo, trên cả iOS Safari lẫn Android Chrome. Chạm lần nữa để di chuyển caret.
- **Chạm hai lần** chọn một từ; **chạm ba lần** chọn tất cả.
- **Nhấn giữ** chọn từ dưới ngón tay (cả giá trị khi bị che) và hiện một tay nắm màu của vòng focus ở mỗi đầu. Kéo mà không nhấc tay để mở rộng vùng chọn; nhấc tay lên thì bắt đầu chỉnh sửa với vùng chọn đó.
- **Tay nắm:** kéo một tay nắm để dời đầu đó của vùng chọn. Gõ chữ, một phím hoặc một lần nhấn chuột sẽ ẩn chúng.
- **Cuộn:** một cú vuốt bắt đầu trên ô nhập vẫn cuộn trang, miễn là ngón tay di chuyển trước khi kịp nhấn giữ.
- **Menu chỉnh sửa**, với `touchMenu()`: một thanh phía trên vùng chọn khi nhấc ngón tay sau lần nhấn giữ.

Vùng chọn được chia sẻ với phần nhập văn bản của nền tảng, nên thao tác sao chép, cắt và dán của hệ thống tác động lên nó.

## Trợ năng

Khi nhận focus, trình đọc màn hình đọc nhãn, loại ô, trạng thái và giá trị, rồi đến mô tả hoặc lỗi, ví dụ `"Email, text field, ada@example.com"`, `"Wi-Fi password, password field, 11 characters"` (giá trị bị che không bao giờ được đọc ra), `"Notes, text area, read only, empty"` (ô trống có placeholder thì đọc placeholder) hoặc `"Email, text field, ada@, invalid, Enter an email like name@example.com"`. Khi bắt đầu chỉnh sửa, nó đọc `"Editing"`. Các nút đọc `"Clear"`, `"Show password"` và `"Hide password"`.

Các mục của menu chỉnh sửa đọc nhãn của chúng; menu chuột phải nhận focus ở mục đầu tiên và trả focus về ô nhập khi đóng.

Ô input ẩn của nền tảng, nơi nhận bàn phím ảo, được ẩn khỏi trình đọc màn hình: trình đọc của ứng dụng nói thay cho ô nhập.

## Adapter

Chạy được trên mọi adapter có đo văn bản và phần nhập văn bản của nền tảng (xem [Adapter](/docs/adapters)); adapter không có phần nhập văn bản vẫn chỉnh sửa được bằng phím. Với `@tv-ui/adapter-solidtv`, văn bản được đo bằng số đo font của renderer và việc chỉnh sửa mở một DOM input ẩn, giúp hiện bàn phím ảo trên webOS, Tizen, Android TV và điện thoại. Các phím Back của remote (webOS `GoBack`, Tizen `XF86Back`) hoạt động như Escape.

Các menu và việc dán tệp cần các module adapter tùy chọn, thêm vào nơi ứng dụng được tạo:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { clipboard } from "@tv-ui/adapter-solidtv/clipboard";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { pasteFiles } from "@tv-ui/adapter-solidtv/paste-files";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([
  overlay,
  rightClick,
  clipboard,
  pasteFiles,
]);
```

`overlay` cần cho cả hai menu và cho phần gợi ý, phần xem trước của token, `hover` cho phần xem trước dưới con trỏ, `rightClick` cho menu chuột phải, `clipboard` cho clipboard của hệ thống (trên trang an toàn; nếu không, các menu giữ một clipboard bên trong ứng dụng), và `pasteFiles` cho `data.files`. Trang [Input base](/base/input#adapter) liệt kê việc mỗi module làm và giới hạn của các nền tảng.

## Theme token

`colors.foreground`, `mutedForeground`, `surface`, `background`, `border`, `ring`, `destructive`, `muted`; `typography.fontFamily`, `sm` (nhãn, hướng dẫn, bộ đếm, các nút), `sm`, `md`, `lg` (ô nhập theo `size`); `spacing.xs`, `sm`, `md`; `radius.sm`, `md`; `focus.ringWidth`; `caret.blink`, `caret.width`, `caret.color` (không bắt buộc: nhấp nháy, độ rộng và màu con trỏ cho mọi Input). Các menu chỉnh sửa: `colors.surface`, `surfaceForeground`, `border`, `ring`; `typography.fontFamily`, `sm`; `radius.md`; `spacing.xs`, `sm`.
