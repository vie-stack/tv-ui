---
title: Dialog
description: Một bảng modal có style phía trên ứng dụng, với tiêu đề, phần thân và các nút.
group: Component
order: 26
---

`Dialog` là một bảng ở giữa màn hình, phía trên ứng dụng đã được làm tối: tiêu đề và mô tả, nội dung bất kỳ, và các nút ở dưới cùng. Dùng nó cho một tác vụ ngắn mà người dùng phải hoàn tất hoặc bỏ qua trước khi đi tiếp: đổi tên thiết bị, một biểu mẫu, điều khoản cần chấp nhận, một lựa chọn cần giải thích. Nó được xây dựng trên [Dialog](/base/dialog) của base, theo giao diện của theme.

Trên TV, dialog nắm remote khi đang mở. Focus đi vào trong nó, các phím mũi tên không ra ngoài được, **Back** đóng nó và focus quay về nút đã mở nó. Chuột hay cảm ứng tới được mọi nút trong nó, và một lần nhấn lên phần ứng dụng bị làm tối bên ngoài sẽ đóng nó.

## Import

```tsx
import { Dialog, useOverlay } from "@tv-ui/component";
```

Dialog được vẽ trên một lớp phía trên ứng dụng và giữ remote bên trong, hai thứ mà adapter cung cấp thành hai module tùy chọn (xem [Adapter](#adapter)). Ứng dụng không dùng overlay nào thì không phải mang chúng theo.

## Cách dùng

`trigger` vẽ thứ mở nó, ngay tại chỗ; `footer` chứa các nút. Một nút bên trong đóng dialog qua `useOverlay()`:

<tv-preview name="component/dialog/usage"></tv-preview>

```tsx
function Close(props: { children: string; variant?: "primary" | "secondary" }) {
  const dialog = useOverlay();
  return (
    <Button
      variant={props.variant ?? "secondary"}
      onPress={() => dialog.close()}
    >
      {props.children}
    </Button>
  );
}

<Dialog
  title="Sign out of this TV?"
  description="Your profiles and downloads stay on your account."
  trigger={(d) => <Button onPress={d.open}>Sign out</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Close variant="primary">Sign out</Close>
    </>
  }
/>;
```

Focus đi tới phần nhận focus đầu tiên của dialog: ô nhập đầu tiên trong phần thân, nếu không thì nút đầu tiên. Đặt `autofocus` cho một nút để bắt đầu ở nút đó. **Up** và **Down** di chuyển giữa phần đầu, phần thân và phần chân.

### Kích thước

`size` đặt chiều rộng theo một thang đo dành cho TV: `"sm"` (640), `"md"` (880, mặc định) hoặc `"lg"` (1200). `width` đặt một giá trị khác; chiều cao theo nội dung, được cắt bớt cho vừa màn hình:

<tv-preview name="component/dialog/sizes"></tv-preview>

```tsx
<List gap={24}>
  <Dialog
    size="sm"
    title="Small"
    trigger={(d) => <Button onPress={d.open}>sm</Button>}
  />
  <Dialog
    size="md"
    title="Medium"
    trigger={(d) => <Button onPress={d.open}>md</Button>}
  />
  <Dialog
    size="lg"
    title="Large"
    trigger={(d) => <Button onPress={d.open}>lg</Button>}
  />
</List>;
```

### Một biểu mẫu

Phần thân là nội dung bất kỳ. Ô nhập, công tắc và danh sách trong đó hoạt động như ở mọi nơi khác; phím mũi tên đi từ ô cuối cùng xuống phần chân:

<tv-preview name="component/dialog/form"></tv-preview>

```tsx
const [name, setName] = createSignal("Living room");

<Dialog
  title="Rename this TV"
  description="Other devices show this name."
  trigger={(d) => <Button onPress={d.open}>Rename</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Close variant="primary">Save</Close>
    </>
  }
>
  <List orientation="vertical" gap={24}>
    <Input label="Name" value={name()} onValueChange={setName} width={800} />
    <Switch label="Show on the home screen" defaultPressed />
  </List>
</Dialog>;
```

### Biểu tượng

`icon` nằm trước tiêu đề: một dấu trạng thái, một hình:

<tv-preview name="component/dialog/icon"></tv-preview>

```tsx
<Dialog
  title="Connection lost"
  description="The stream will resume when the network is back."
  icon={<StatusMark glyph="!" color="#f59e0bff" />}
  trigger={(d) => <Button onPress={d.open}>Show</Button>}
  footer={<Close variant="primary">OK</Close>}
/>;
```

### Nội dung cuộn

Dialog không bao giờ tràn ra ngoài màn hình. Phần thân lấy chỗ mà stage còn lại, trừ lề, padding, phần đầu và phần chân; nội dung cao hơn chỗ đó cuộn bên trong phần thân, còn tiêu đề, nút × và các nút bấm đứng yên, như modal của một trang web. Khi cuộn, nội dung chạy qua khoảng cách tới phần đầu và qua padding tới mép dưới của panel (hoặc tới phần chân), và khi cuộn hết, bằng phím, con lăn, kéo hay vuốt đều như nhau, thì chỉ cách mép đúng bằng padding (cả khi nằm sát đáy: phần góc bo chạy quá mép màn hình không lấy mất phần padding đó). Bạn không phải đặt gì. Khi phần thân có control (các dòng cài đặt, một danh sách lựa chọn), **Up** và **Down** giữ thứ tự của chúng và phần thân cuộn để control đang focus hiện ra trọn vẹn, cả vòng focus. Khi chỉ có văn bản, phần thân là một điểm dừng focus mà **Down** và **Up** cuộn từng bước, rồi chuyển xuống phần chân. Con lăn và trackpad cuộn nó theo từng pixel, chuột hay ngón tay kéo được nó và nó trôi tiếp, và thanh cuộn nằm trong padding bên phải của panel, không bao giờ đè lên nội dung (trên TV là một thanh mảnh ở đó). Một List trong phần thân được phần thân cuộn: đừng đặt chiều cao riêng cho nó.

Khi phần thân cần một chiều cao cố định, dùng `bodyHeight`: phần thân luôn cao như vậy và cuộn phần dài hơn, theo cùng cách. Các control trong nó giữ thứ tự của mình, và mỗi control được cuộn vào tầm nhìn khi nhận focus. Chỉ có văn bản (điều khoản dài, ghi chú phát hành) thì phần thân là một điểm dừng focus: **Down** và **Up** cuộn nó, rồi đi tiếp xuống phần chân khi tới cuối; con lăn chuột và thao tác kéo cũng cuộn nó, và một thanh cuộn cho biết bạn đang ở đâu. Đó là văn bản để đọc, không phải một control: chuột trên nó hiện con trỏ mặc định của trang và không có giao diện hover, kể cả khi nó đang giữ focus:

<tv-preview name="component/dialog/scrolling"></tv-preview>

```tsx
<Dialog
  title="Terms of use"
  bodyHeight={420}
  bodyLabel="Terms of use, press Down to read on"
  trigger={(d) => <Button onPress={d.open}>Read the terms</Button>}
  footer={
    <>
      <Close>Decline</Close>
      <Close variant="primary">Accept</Close>
    </>
  }
>
  <Text width={760}>{terms}</Text>
</Dialog>;
```

### Đóng

Mặc định **Back** (hoặc **Escape**), nút × và một lần nhấn bên ngoài sẽ đóng dialog. `closeOnBack` và `closeOnPressOutside` tắt hai cách cuối, `closeButton={false}` bỏ nút ×, và `scrim={false}` để ứng dụng không bị làm tối (nó vẫn không nhận con trỏ khi dialog đang mở):

<tv-preview name="component/dialog/dismissal"></tv-preview>

```tsx
<List gap={24}>
  <Dialog
    title="Back only"
    closeOnPressOutside={false}
    trigger={(d) => <Button onPress={d.open}>No outside press</Button>}
  />
  <Dialog
    title="Use the button"
    closeOnBack={false}
    closeOnPressOutside={false}
    closeButton={false}
    trigger={(d) => <Button onPress={d.open}>Button only</Button>}
    footer={<Close variant="primary">Done</Close>}
  />
  <Dialog
    title="No scrim"
    scrim={false}
    trigger={(d) => <Button onPress={d.open}>No scrim</Button>}
  />
</List>;
```

Luôn giữ ít nhất một lối ra: trên remote, một dialog bỏ qua Back phải có một nút đóng nó.

### Thay đổi chưa lưu

`onBeforeClose(reason)` chạy trước mỗi lần đóng, kèm lý do: `"back"` (Back hoặc Escape), `"outside"` (một lần nhấn bên ngoài), `"dismiss"` (nút ×) hoặc `"close"` (một nút gọi `close()`); trả về `false` để giữ dialog mở, chẳng hạn để hỏi về các thay đổi trước:

<tv-preview name="component/dialog/unsaved"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);
const [dirty, setDirty] = createSignal(false);
const [asking, setAsking] = createSignal(false);

<>
  <Dialog
    open={open()}
    onOpenChange={setOpen}
    onBeforeClose={(reason) => {
      if (reason === "close" || !dirty()) return true;
      setAsking(true);
      return false;
    }}
    title="Edit profile"
  >
    <Input label="Display name" onValueChange={() => setDirty(true)} />
  </Dialog>
  <AlertDialog
    open={asking()}
    onOpenChange={setAsking}
    title="Discard your changes?"
    confirmLabel="Discard"
    variant="danger"
    onConfirm={() => setOpen(false)}
  />
</>;
```

### Dialog lồng nhau

Một dialog có thể mở một dialog khác. Dialog mới hơn được vẽ ở trên; **Back** đóng dialog trên cùng trước và focus quay vào dialog bên dưới:

<tv-preview name="component/dialog/nested"></tv-preview>

```tsx
<Dialog
  title="Settings"
  trigger={(d) => <Button onPress={d.open}>Settings</Button>}
  footer={
    <>
      <Dialog
        size="sm"
        title="Advanced"
        trigger={(d) => <Button onPress={d.open}>Advanced…</Button>}
        footer={<Close variant="primary">Back</Close>}
      />
      <Close variant="primary">Done</Close>
    </>
  }
/>;
```

### Controlled

`open` và `onOpenChange(open, reason)` giao quyền cho ứng dụng, cho một dialog mở từ bất kỳ đâu (một bộ hẹn giờ, một tin nhắn) hoặc đóng khi công việc xong. Không có `trigger`, dialog không vẽ gì tại chỗ:

<tv-preview name="component/dialog/controlled"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);

<>
  <Button
    onPress={() => {
      setOpen(true);
      checkForUpdates().then(() => setOpen(false));
    }}
  >
    Check for updates
  </Button>
  <Dialog
    open={open()}
    onOpenChange={setOpen}
    title="Checking for updates…"
    description="This closes when the check is done."
  />
</>;
```

### Chuyển động

Dialog mờ dần vào và lớn dần từ 96% tới kích thước của nó theo `motion` của theme (200 ms, ease-out), lớp phủ (`colors.overlay`, đen 80% trừ khi theme đặt nó) mờ dần vào trong cùng thời gian, độ rõ của bảng đi trước nó để một bảng sáng không bị tối đi giữa chừng; khi đóng thì chạy ngược lại (200 ms, thu về 96% trong lúc mờ đi, độ rõ của bảng đi sau lớp phủ), và trong lúc rời đi nó không nhận phím hay lần nhấn nào. `entrance` chọn `"scale"` (mặc định), `"fade"`, `"slide"` (trượt xuống một chút khi mờ dần) hoặc `"none"`; `animated={false}` hiện nó ngay lập tức:

<tv-preview name="component/dialog/motion"></tv-preview>

```tsx
<List gap={24}>
  <Dialog
    entrance="scale"
    title="Scale"
    trigger={(d) => <Button onPress={d.open}>scale</Button>}
  />
  <Dialog
    entrance="fade"
    title="Fade"
    trigger={(d) => <Button onPress={d.open}>fade</Button>}
  />
  <Dialog
    entrance="slide"
    title="Slide"
    trigger={(d) => <Button onPress={d.open}>slide</Button>}
  />
  <Dialog
    animated={false}
    title="None"
    trigger={(d) => <Button onPress={d.open}>none</Button>}
  />
</List>;
```

Khi người dùng muốn giảm chuyển động (cài đặt của nền tảng, hoặc theme có `motion.reduced`), mọi kiểu xuất hiện chỉ còn mờ dần: không gì di chuyển hay lớn dần. Trên TV chậm, hãy truyền một theme có `motion.duration` bằng `0` để dialog hiện ngay.

### Khoảng trống dưới tiêu đề

Phần nội dung cao hơn chỗ của nó cuộn lên đến sát mép tiêu đề. Truyền `headerFade={headerFade()}`, từ `@tv-ui/component/dialog/header-fade`, thì nội dung mờ dần ở ngay dưới tiêu đề, nên không gì đến sát tiêu đề khi cuộn. Phần mờ hiện dần theo những pixel cuộn đầu tiên: ở đầu trang nội dung đứng đúng chỗ cũ, không có khoảng trống thứ hai, không gì bị nhạt đi, và nội dung vừa chỗ thì không vẽ thêm gì. Nút mà phím di chuyển đến dừng ở ngoài phần mờ. `height` là chiều dài phần mờ (mặc định `spacing.lg + spacing.sm` của theme, 28 pixel CSS trên điện thoại), `gap` là phần nó lấy của khoảng cách dưới phần đầu (mặc định `spacing.sm`, nhiều nhất bằng khoảng cách đó), `color` là màu của bảng khi nó không phải `colors.surface`. `AlertDialog` và `Sheet` cũng nhận prop này. Đây là một module riêng: dialog không dùng nó thì không mang theo nó:

<tv-preview name="component/dialog/headerGap"></tv-preview>

```tsx
import { headerFade } from "@tv-ui/component/dialog/header-fade";

<Dialog
  title="Settings"
  headerFade={headerFade()}
  trigger={(d) => <Button onPress={d.open}>Settings</Button>}
>
  <SettingsRows />
</Dialog>;
```

`Fade`, từ cùng module, là phần mờ đó cho một trang của bạn cuộn dưới một thanh: đặt nó lên cạnh của trang (`edge="bottom"` cho cạnh dưới), `color` là màu nền của trang và `past` là trang đã cuộn quá cạnh đó bao xa.

### Đổi chiều cao

Truyền `resize={dialogResize()}`, từ `@tv-ui/component/dialog/resize`, và khi nội dung lớn lên hay nhỏ đi lúc đang mở (một công tắc hiện thêm, một tab có các ô khác, một thông báo xuất hiện hay biến mất), bảng đổi dần sang chiều cao mới theo `motion` của theme (200 ms, ease-out) thay vì nhảy: dialog ở giữa lớn và nhỏ từ tâm của nó, dialog neo ở đáy nhờ kéo để đóng thì từ cạnh dưới của stage. Bảng cắt nội dung trong lúc đổi, nên không gì hiện ra ngoài nó, và mỗi khung hình chỉ bảng được dàn lại, không bao giờ là ứng dụng phía sau. Khi giảm chuyển động, với `animated={false}` hoặc một `height` cố định, nó nhận chiều cao mới ngay. Đây là một module riêng: dialog không dùng nó thì không mang theo nó (`dialogResize({ motion })` dùng một chuyển động khác):

<tv-preview name="component/dialog/resize"></tv-preview>

```tsx
import { dialogResize } from "@tv-ui/component/dialog/resize";

const [details, setDetails] = createSignal(false);

<Dialog
  title="Download quality"
  resize={dialogResize()}
  trigger={(d) => <Button onPress={d.open}>Quality</Button>}
>
  <List orientation="vertical" gap={16}>
    <Switch
      label="Show details"
      pressed={details()}
      onPressedChange={setDetails}
    />
    {details() && <Text>High uses about 1.4 GB an hour.</Text>}
  </List>
</Dialog>;
```

### Kéo để đóng

Trên màn hình cảm ứng, dialog có thể hoạt động như bottom sheet của điện thoại. Truyền cho nó `drag={dragToClose()}` từ `@tv-ui/component/dialog/drag`: trên màn hình cảm ứng (con trỏ chính là loại thô, `(pointer: coarse)`) nó neo ở cạnh dưới stage, rộng hết stage, trượt lên từ đó trong 200 ms, và hiện một thanh nắm (pill) mảnh ở đầu, thay cho khoảng đệm phía trên: cách mép hai `spacing.xs` và cách tiêu đề nửa `spacing.xs`, nên tiêu đề nằm ngay dưới nó, khoảng trống phía trên pill bằng khoảng giữa pill và chữ của tiêu đề. Pill co giãn theo `spacing.xs` của theme (`36×4` trong theme desktop gọn, `72×8` trong theme 1080p/điện thoại). Bảng đi theo ngón tay kéo dải trên cùng xuống; thả ra khi đã kéo quá `distance` (120 pixel CSS: `120` trong theme desktop gọn, `240` trên stage 2× của điện thoại), hoặc hất nhanh xuống, thì nó trượt xuống trong 220 ms và đóng (`reason` là `"dismiss"`); thả sớm hơn thì nó bật về chỗ cũ trong 250 ms. Chạm hoặc nhấp vào pill cũng đóng nó và trượt xuống khi có hoạt ảnh. Khi có chuột (con trỏ loại mịn, `(any-pointer: fine)`) dialog vẫn ở giữa với pill mảnh ở đầu: chuột kéo nó xuống y như vậy, trượt xuống đồng thời mờ dần khi đóng. Trên TV chỉ có remote thì không có gì thay đổi.

Preview truyền `touch: true` để giao diện cảm ứng hiện trên mọi màn hình; hãy kéo pill bằng chuột hoặc ngón tay. Ứng dụng thì bỏ `touch` đi:

<tv-preview name="component/dialog/drag"></tv-preview>

```tsx
import { dragToClose } from "@tv-ui/component/dialog/drag";

<Dialog
  title="Continue on your phone?"
  description="Drag the pill down to close."
  drag={dragToClose()}
  trigger={(d) => <Button onPress={d.open}>Open</Button>}
  footer={<Close variant="primary">Continue</Close>}
/>;
```

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `touch` | `boolean` | `(pointer: coarse)` | Có neo kèm pill hay không. Chỉ đọc một lần. |
| `pointer` | `boolean` | `(any-pointer: fine)`, hoặc `touch` | Có hiện pill trên dialog ở giữa cho chuột hay không. Chỉ đọc một lần. |
| `distance` | `number` | `30 × spacing.xs` (`120` desktop, `240` TV/điện thoại) | Kéo xuống bao xa (pixel stage) thì thả ra sẽ đóng. |
| `label` | `string` | `"Close"` | Điều pill đọc lên; **OK** trên nó sẽ đóng. |
| `color` | `Color` | `colors.border` | Màu của pill. |
| `focusColor` | `Color` | màu nền focus | Màu của pill khi dải của nó có focus. |
| `pill` | `{ width?: number; height?: number; radius?: number }` | `9 × spacing.xs` × `spacing.xs` (`36×4` desktop, `72×8` TV/điện thoại); `radius` bằng nửa chiều cao, tối đa `radius.full` của theme | Kích thước và bán kính góc của pill theo pixel stage: theme có góc vuông (`radius.full` bằng 0) cho pill vuông. |
| `elastic` | `boolean` | `false` | Lớp phủ mờ dần theo tấm khi kéo xuống và đậm lại theo nó, và tấm gắn ở đáy nhích lên được một chút, như các tấm của điện thoại. Không có nó, lớp phủ giữ nguyên tới khi hộp thoại đóng. |
| `onScrim` | `(left: number, motion: Motion) => void` | | Khi có `elastic`: cho biết lớp phủ còn bao nhiêu (1 đến 0) khi việc kéo làm nó đổi, để app tự làm tối phần của mình. |

Khi có chuột mà không có màn hình cảm ứng (ở đây là `touch: false, pointer: true`, để nó hiện trên mọi màn hình):

<tv-preview name="component/dialog/dragDesktop"></tv-preview>

### Vùng tiêu đề

Với extension `pointerTarget` của adapter (`@tv-ui/adapter-solidtv/pointer-target` hoặc `@tv-ui/adapter-viestack/pointer-target`), vùng tiêu đề (box của header: icon, tiêu đề và mô tả) cũng kéo được dialog, như pill: con trỏ là `grab` khi ở trên nó và `grabbing` khi đang kéo, và cùng khoảng cách hay cú vuốt đó sẽ đóng nó. Chạm vào đó không đóng gì (chỉ chạm vào pill mới đóng). Các nút và ô nhập trong header giữ cách nhấn và con trỏ của chúng: nhấn vào × là của ×. Nó chỉ dành cho con trỏ: phím không bao giờ tới nó, và focus không dừng ở đó. Không có extension thì chỉ pill kéo được.

```tsx
import { pointerTarget } from "@tv-ui/adapter-solidtv/pointer-target";

const { render } = createRendererWith([overlay, pointerTarget]);
```

Phần kéo là một module riêng: ứng dụng không import `@tv-ui/component/dialog/drag` thì không mang theo chút nào của nó. Focus vẫn như khi không có nó: khi mở, focus đi vào nội dung của dialog (không phải pill), và quay về trigger ngay khi nó bắt đầu đóng, nên không gì đang rời đi còn giữ focus. Khi giảm chuyển động, phần kéo vẫn theo ngón tay, nhưng dialog đóng và bật về ngay lập tức.

### Tiêu đề căn giữa

`titleAlign="center"` căn giữa tiêu đề và mô tả theo toàn bộ chiều rộng phần đầu, từng dòng một, nên mô tả dài xuống thành các dòng căn giữa (khi có `closeButton` mà không có `icon`, một khoảng đệm tương ứng ở bên trái tiêu đề cân bằng với nút ×; mô tả nằm dưới cả hai). Nó đi cùng `drag={dragToClose()}` rất gọn gàng:

<tv-preview name="component/dialog/centeredTitle"></tv-preview>

```tsx
import { dragToClose } from "@tv-ui/component/dialog/drag";

<Dialog
  title="Display settings"
  description="Balanced across the full header width."
  titleAlign="center"
  drag={dragToClose()}
  trigger={(d) => <Button onPress={d.open}>Open</Button>}
  footer={<Close variant="primary">Done</Close>}
/>;
```

### Tùy biến giao diện

Các prop Box trên dialog tạo kiểu cho bảng của nó: `color`, `radius`, `padding`, `border`:

<tv-preview name="component/dialog/styling"></tv-preview>

```tsx
const theme = useTheme();

<Dialog
  title="Now playing on your phone"
  color={theme.colors.secondary}
  radius={4}
  padding={64}
  trigger={(d) => <Button onPress={d.open}>Open</Button>}
/>;
```

## Props

Mọi prop của [Dialog base](/base/dialog#props) đều được nhận (`open`, `defaultOpen`, `onOpenChange`, `trigger`, `closeOnBack`, `closeOnPressOutside`, `onBeforeClose`, `onClose`, `trap`, `width`, `height`, `x`, `y`, `top`, `margin`, `entrance`, `restoreFocus` và các prop box của bảng), với những bổ sung và thay đổi sau:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | | Tiêu đề, theo cỡ chữ `lg` và độ đậm tiêu đề của theme (`typography.weight.title`, 600 trong các theme của bộ kit, khi ứng dụng đã tải mặt chữ đó); cũng được đọc lên. Tiêu đề dài xuống dòng trong phần chỗ biểu tượng và nút × chừa lại, không bao giờ nằm dưới nút ×. |
| `description` | `string` | | Văn bản dưới tiêu đề, màu nhạt, rộng hết phần trong của khung (chỉ tiêu đề chừa chỗ cho nút ×); cũng được đọc lên. |
| `titleAlign` | `"start" \| "center"` | `"start"` | Vị trí của tiêu đề và mô tả ở phần đầu; `"center"` căn giữa chúng theo toàn bộ chiều rộng phần đầu. |
| `headerFade` | `HeaderFade` | | Làm mờ dần nội dung cuộn ở ngay dưới phần đầu: `headerFade()` từ `@tv-ui/component/dialog/header-fade` (xem [Khoảng trống dưới tiêu đề](#khoảng-trống-dưới-tiêu-đề)). Chỉ đọc một lần. |
| `icon` | `Element` | | Trước tiêu đề. |
| `children` | `Element` | | Phần thân. |
| `footer` | `Element` | | Các nút ở dưới cùng, trong một hàng mà phím mũi tên đi qua được. |
| `footerAlign` | `"start" \| "center" \| "end"` | `"end"` | Vị trí các nút của phần chân. |
| `closeButton` | `boolean` | `true` | Một nút × ở phần đầu. |
| `closeLabel` | `string` | `"Close"` | Điều nút × đọc lên. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Rộng 640, 880 hoặc 1200; `width` được ưu tiên. |
| `bodyHeight` | `number` | chỗ stage còn lại | Chiều cao của phần thân: nội dung dài hơn cuộn trong đó, mỗi control được đưa vào tầm nhìn, chỉ có văn bản thì là một điểm dừng focus. Không có nó, phần thân cao bằng nội dung, nhiều nhất là chỗ stage còn lại. |
| `bodyLabel` | `string` | `title` | Điều phần thân cuộn đọc lên khi nhận focus. |
| `scrim` | `boolean` | `true` | Làm tối ứng dụng phía sau. |
| `animated` | `boolean` | `true` | `false`: không có hiệu ứng vào hay ra (và với `resize`, nhận chiều cao mới ngay). |
| `entrance` | `"scale" \| "fade" \| "slide" \| "none"` | `"scale"` | Cách nó xuất hiện; chỉ mờ dần khi giảm chuyển động. |
| `drag` | `DialogDrag` | | Kéo để đóng trên màn hình cảm ứng hoặc bằng chuột: `dragToClose()` từ `@tv-ui/component/dialog/drag` (xem [Kéo để đóng](#kéo-để-đóng)). Chỉ đọc một lần. |

`useOverlay()`, gọi bên trong dialog, trả về `{ close(reason?) }`: một nút đóng dialog bao quanh nó mà không cần signal riêng.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| đóng | Không vẽ gì ngoài `trigger`. |
| đang mở | Mờ dần vào và lớn dần từ 96% (hoặc trượt) trong `motion.duration` của theme, lớp phủ mờ dần vào cùng lúc. Có kéo để đóng trên màn hình cảm ứng thì nó trượt lên từ cạnh dưới; khi giảm chuyển động thì chỉ mờ dần. |
| mở | Một bảng tô `colors.surface`, viền 2px `colors.border`, góc `radius.lg`, đệm `spacing.lg`, phía trên ứng dụng được làm tối bằng `colors.overlay` (đen 80% trừ khi theme đặt nó; 70% trong các theme desktop). |
| đang đổi cỡ | Với `resize`, nội dung lớn lên hay nhỏ đi: bảng đổi dần sang chiều cao mới trong `motion.duration`, cắt nội dung trong lúc đó. |
| đang đóng | Chạy ngược kiểu xuất hiện; focus đã quay về, và trong lúc đó nó không nhận phím hay lần nhấn nào. |
| đang kéo | Có kéo để đóng: đi theo ngón tay xuống, rồi đóng hoặc bật về. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **OK** / **Enter** | Nhấn nút đang có focus, chỉnh sửa ô nhập đang có focus. |
| **Up** / **Down** | Di chuyển giữa phần đầu (×), phần thân và phần chân; bên trong một danh sách hay một phần thân cuộn, di chuyển trong đó trước. |
| **Left** / **Right** | Di chuyển dọc các nút của phần chân, và trong phần thân. |
| **Back** / **Escape** | Đóng dialog (`reason` là `"back"`), trừ khi `closeOnBack` là `false` hoặc `onBeforeClose` từ chối. Một ô nhập đang chỉnh sửa sẽ kết thúc chỉnh sửa trước. |

Phím mũi tên không bao giờ rời khỏi dialog (`trap`), và không gì phía sau nhận được focus. Khi nó đóng, focus quay về node đã có focus lúc nó mở, thường là trigger; với dialog lồng nhau, về dialog bên dưới.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** đánh dấu nút dưới con trỏ, chỉ bên trong dialog; click chuyển focus tới nó và bấm nó.
- **Click** nhấn một nút; một ô nhập bắt đầu chỉnh sửa.
- **Click bên ngoài** bảng sẽ đóng dialog (`reason` là `"outside"`), trừ khi `closeOnPressOutside` là `false`. Cú click đó không nhấn gì phía sau, và click phải lên vùng bị làm tối không làm gì. Ứng dụng phía sau không nhận rê chuột, con trỏ chuột hay lần nhấn nào khi một dialog đang mở, dù có lớp phủ hay không, kể cả khi nó đang rời đi; dialog trên một sheet tự đóng một mình (xem [Base: Chuột và con trỏ](/base/dialog#chuột-và-con-trỏ)).
- **Con lăn**, trackpad và **kéo** cuộn một phần thân cuộn theo từng pixel, và thanh cuộn của nó (thanh cuộn mặc định của ứng dụng) kéo được. Chúng chỉ tới dialog: màn hình phía sau không bao giờ cuộn, và con lăn trên vùng bị làm tối không cuộn gì.

## Cảm ứng

Một cú chạm nhấn một nút hoặc chỉnh sửa một ô nhập, một cú chạm vào vùng tối bên ngoài đóng dialog, và vuốt trên một phần thân cuộn sẽ cuộn nó. Với [kéo để đóng](#kéo-để-đóng), dialog neo ở cạnh dưới kèm một pill: kéo nó xuống để đóng.

## Trợ năng

Khi mở, tiêu đề và mô tả được đọc lên, sau những gì đang được đọc (`urgent` đọc chúng ngay lập tức), rồi nút đang có focus tự đọc tên mình: `"Sign out of this TV?, Your profiles and downloads stay on your account"`, `"Cancel, button"`. Nút × đọc `closeLabel`. Một phần thân cuộn đọc `bodyLabel` khi nhận focus. Mọi thứ phía sau dialog nằm ngoài tầm của focus và con trỏ cho tới khi nó đóng, và focus quay về chỗ cũ.

## Adapter

Dialog cần `Overlay` (một lớp phía trên ứng dụng) và `FocusScope` (một phần của cây giữ các phím mũi tên và bắt Back) của adapter. Cả hai đều tùy chọn trong `HostAdapter`: thiếu `Overlay` thì dialog không vẽ gì, thiếu `FocusScope` thì nó vẫn vẽ nhưng phím mũi tên có thể ra ngoài và Back đi tới ứng dụng; `@tv-ui/adapter-solidtv` cung cấp chúng thành các module tùy chọn:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay, focusScope]);
```

Thêm cả `hover`, cho các component phản hồi khi con trỏ lướt qua (`onHover`). Trang [Dialog base](/base/dialog#adapter) có chi tiết.

## Theme token

`colors.surface`, `surfaceForeground`, `mutedForeground`, `border`, `ring`, `muted`, `overlay` (tùy chọn: lớp phủ; đen 80% khi không có); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.sm`, `lg`, `full`; `focus.ringWidth`, `scale`; `motion.duration`, `easing`. Các nút là [Button](/components/button), với các token của nó.
