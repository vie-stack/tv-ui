---
title: NavLayout
description: Khung của một màn hình có menu ở trên hoặc bên trái.
group: Block
order: 46.5
---

`NavLayout` là khung của một màn hình có menu: các hàng của trang với một [TopNav](/blocks/top-nav) phía trên, hoặc một [SideNav](/blocks/side-nav) bên cạnh. Một prop, `position`, dời menu, nên app có thể cho người dùng chọn (một cài đặt giữ trong bộ nhớ của trình duyệt) và mọi màn hình làm theo.

## Import

```tsx
import { NavLayout, navPageWidth } from "@tv-ui/block/nav-layout";
```

## Cách dùng

<tv-preview name="block/nav-layout/usage"></tv-preview>

```tsx
<NavLayout
  position={position()}
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
    { id: "search", label: "Search" },
  ]}
  active="home"
  onActivate={showSection}
  start={<Wordmark />}
  end={<Button label="Settings">Settings</Button>}
>
  <HeroBanner autofocus {...hero} />
  <ContentRail title="Popular" items={popular} x={64} />
</NavLayout>;
```

Ở trên, thanh menu đứng cố định trên trang khi trang cuộn (`fixed`, mặc định; `fixed={false}` biến nó thành hàng đầu của trang, cuộn đi cùng trang). Bên trái, menu đứng yên và trang cuộn trong cột riêng, rộng `navPageWidth("left", stage.width)` (chiều rộng stage trừ menu thu gọn, 112). Cho các hàng của trang chiều rộng đó:

```tsx
const width = navPageWidth(position(), stage.width);
<HeroBanner width={width} {...hero} />;
```

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `position` | `"top" \| "left"` | `"top"` | Chỗ của menu. |
| `items` | `readonly NavItem[]` | bắt buộc | `{ id, label, icon?, disabled?, href? }` cho mỗi mục. Một `icon` kiểu `NavIcon` (`(p) => <Icon icon={search} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />`) vẽ icon vector trước nhãn khi menu ở trên và ở chỗ ký tự khi menu ở bên trái, trên mọi thiết bị dù có font nào. `href`, địa chỉ trang của nó, dành cho [Context Menu](/components/context-menu) của ứng dụng và extension `links`. |
| `active` | `string` | | Mục hiện tại. |
| `onActivate` | `(id: string) => void` | | Enter trên một mục. |
| `start` | `Element` | | Logo: trước các tab khi ở trên, phía trên các mục khi ở bên trái. |
| `end` | `Element` | | Các phần tử nhận focus sau các mục (nút cài đặt): ở cuối thanh, hoặc tách riêng dưới các mục. |
| `navRef` | `(node: HostNode) => void` | | List của menu, để biết focus có ở trong menu không. |
| `gap` | `number` | `spacing.md` | Khoảng cách giữa các hàng của trang. |
| `scrollBar` | `ScrollBarFeature` | thanh cuộn mặc định của app | Thanh cuộn của trang, cho con trỏ. |
| `scrollBarFull` | `boolean` | `false` | Với thanh cố định: thanh cuộn của trang được vẽ trên thanh menu, từ mép trên của stage. Xem [Thanh cố định](#thanh-cố-định). |
| `scrollMargin` | `number \| { start?: number; end?: number }` | | Khoảng trang chừa phía trên (`start`) và phía dưới (`end`) hàng có focus khi remote cuộn nó: thấy một phần hàng kế tiếp, chỗ cho tiêu đề của một rail. Cần extension `scrollMargin` của adapter. Xem [Khoảng chừa khi cuộn](/base/list#khoảng-chừa-khi-cuộn). |
| `rail` | `NavRailFeature` | | Bên trái, một rail mở ra phủ lên trang: `navRail()`. Xem [Rail phủ lên trang](#rail-phủ-lên-trang). |
| `fixed` | `boolean` | `true` | Ở trên: thanh menu đứng yên ở đỉnh màn hình khi trang cuộn bên dưới. `false`: nó là hàng đầu của trang và cuộn đi. Xem [Thanh cố định](#thanh-cố-định). |
| `backdrop` | `(props: NavBarBackdropProps) => Element` | | Nền của thanh cố định khi trang đã rời đỉnh: `Backdrop` cho thanh kính mờ. Mặc định là nền `colors.background`. |
| `endAt` | `"tabs" \| "edge"` | `"tabs"` | Ở trên, chỗ của `end`: ngay sau các tab, hoặc sát mép phải của thanh. |
| `onStartPress` | `() => void` | | Click hoặc chạm vào `start` ở trên (logo dẫn về trang chủ), và vào `header` của ngăn kéo, cú chạm đó cũng đóng ngăn kéo. Remote không bao giờ dừng ở đó; chuột hiện con trỏ dạng tay và giao diện hover của ảnh (mờ đi một bậc, hoặc với `hoverOutline` là viền mảnh). Chỉ đọc một lần. |
| `startLabel` | `string` | `"Home"` | Điều trình đọc màn hình nói cho `start` khi có `onStartPress`. |
| `drawer` | `NavDrawerFeature` | | Ở trên trên một stage hẹp (điện thoại cầm dọc): `navDrawer()`, các mục nằm trong một ngăn kéo trượt từ bên trái sau một nút menu. Xem [Ngăn kéo trên điện thoại](#ngăn-kéo-trên-điện-thoại). |
| `children` | `Element` | | Các hàng của trang. |
| `first` | `(bar: Element \| undefined) => Element` | | Hàng đầu tiên của trang, được trao thanh menu để tự vẽ đè lên mình: `header` của một [HeroBanner](/blocks/hero), để ảnh của nó chạy lên tới dưới menu. Khi menu ở bên trái, nó không nằm trong trang, và hàng này được trao `undefined`. |

`navPageWidth(position, width)` trả về chiều rộng của trang bên cạnh menu ở `position` trên một stage rộng `width`.

## Rail phủ lên trang

`rail={navRail()}` (từ `@tv-ui/block/nav-layout/rail`, tùy chọn: một layout không dùng nó không mang chút mã nào của nó) vẽ menu bên trái thành một rail mở ra phủ lên trang thay vì đẩy trang sang bên.

<tv-preview name="block/nav-layout/railUsage"></tv-preview>

```tsx
import { NavRailButton, navRail } from "@tv-ui/block/nav-layout/rail";

const rail = navRail({
  expandLabel: "Mở rộng menu",
  collapseLabel: "Thu gọn menu",
});

<NavLayout
  position="left"
  rail={rail}
  items={[
    { id: "home", label: "Trang chủ", icon: HomeIcon },
    { id: "search", label: "Tìm kiếm", icon: SearchIcon },
  ]}
  active="home"
  onActivate={showSection}
  start={<LogoMark />}
  end={
    <NavRailButton icon={SettingsIcon} label="Cài đặt" onPress={openSettings} />
  }
>
  <ContentRail autofocus title="Phổ biến" items={popular} x={64} />
</NavLayout>;
```

- **Thu gọn** (mặc định): một cột rộng `SIDE_NAV_WIDTH` (112) màu `colors.surface` với icon của các mục (hãy cho mỗi mục một `icon`; không có thì hiện chữ cái đầu của nhãn), `start` (logo dạng icon) căn giữa phía trên, cả khối căn giữa theo chiều dọc, và một nút thu/mở (mũi tên) ở dưới cùng. Trang nằm bên cạnh, rộng `navPageWidth("left", width)`, như khi không có rail.
- **Mở**: rail rộng ra `openWidth` (360), hoặc rộng hơn khi nhãn của một hàng cần (mọi `NavRailButton` trong rail: các mục, của `end`, nút thu/mở với cả hai nhãn, nên nhãn dài nhất luôn còn khoảng trống phía sau bằng khoảng trước icon, ở mọi ngôn ngữ), phủ lên trang, trang không dịch chuyển, và hiện nhãn cạnh icon của mỗi mục; trên stage thấp logo, các mục và `end` không bao giờ đè lên nút thu/mở: lề trên dưới thu từ `spacing.xl` xuống `spacing.sm`, thấp hơn nữa thì logo nằm yên ở trên, `end` và nút thu/mở nằm yên ở dưới, và chỉ các mục cuộn ở giữa, trong một hộp cắt phần thừa (khi thu gọn cũng như khi mở): phím giữ mục đang focus trong tầm nhìn, con lăn chuột, kéo chuột và vuốt ngón tay (có quán tính) cuộn chúng, và thanh cuộn của app (của `ScrollBarProvider`, trên TV không có) được vẽ trong lề bên của rail, không bao giờ đè lên một hàng; Up từ `end` quay về mục cuối; một lớp phủ (`colors.overlay`) làm tối trang. Chiều rộng, nhãn và lớp phủ chạy theo `motion` (tức thì khi giảm chuyển động).
- Rail mở khi focus ở trong nó. Left từ cột đầu của trang, hoặc một cú click hay chạm vào nút thu/mở, mở nó trên mục của mục hiện tại. Right, Back (Escape), OK trên nút thu/mở, hoặc click hay chạm vào lớp phủ trả focus về trang đúng chỗ cũ và đóng rail; cú bấm lên lớp phủ không bấm gì phía sau. Focus quay về đúng nơi nó đang hiện, như một [dialog](/components/dialog) đóng lại trả focus cho nút mở nó: không danh sách nào cuộn, nên trang đã được cuộn bằng con lăn chuột, kéo chuột hay ngón tay khi rail đang đóng vẫn đứng yên ở đó (hàng có focus có thể nằm ngoài màn hình; phím tiếp theo đến hàng đang hiện, với `nearestVisible`). Chọn một mục cũng đóng rail: mục hiện tại trả focus về trang, mục khác để focus cho màn hình của mục đó (`autofocus` của nó).
- Các mục là hàng kiểu nút: mục hiện tại màu `colors.secondary`, mục có focus màu focus của theme (không viền, không phóng to), nền đổi màu khi hover và hiệu ứng bấm khi dùng con trỏ. `NavRailButton` vẽ một hàng cùng kiểu cho `end` (nút cài đặt); nó theo rail chứa nó.
- Cần extension `focusScope` của adapter (các hàm khởi động của `@tv-ui/app` bật sẵn): trang và rail mỗi bên là một `FocusScope`, nghe các phím mà nội dung của nó không dùng.
- **Kính mờ**: `navRail({ backdrop: Backdrop })`, với [Backdrop](/components/backdrop) từ `@tv-ui/component/backdrop` và extension `backdrop` của adapter, vẽ rail thành bản làm mờ của trang phía sau với màu phủ của theme (`backdrop.tint`, nếu không có thì `surface` ở 65%) thay cho `surface` đặc; khi phần làm mờ được vẽ, lớp phủ chỉ giữ `backdrop.scrim` (một nửa) độ đậm. Khi GPU không làm mờ được, hoặc quá chậm, rail là màu đặc và lớp phủ đậm như khi không dùng nó. Đừng dùng trên TV. Rail không dùng nó thì không mang chút code nào của Backdrop.

<tv-preview name="block/nav-layout/railFrosted"></tv-preview>

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `openWidth` | `number` | `360` | Chiều rộng tối thiểu của rail khi mở: rail rộng hơn khi một nhãn cần. |
| `expandLabel` | `string` | `"Expand menu"` | Nhãn nút thu/mở khi thu gọn (hiện khi mở, được đọc lên). Một getter theo kịp việc đổi ngôn ngữ. |
| `collapseLabel` | `string` | `"Collapse menu"` | Nhãn nút thu/mở khi mở, và của lớp phủ. |
| `backdrop` | `(props) => Element` | | `Backdrop`: rail dạng kính mờ (ở trên). |
| `backToMenu` | `boolean` | `false` | Back (Escape, Backspace, phím Back của remote) mà trang không dùng sẽ mở rail ở mục của mục hiện tại, như Left từ cột đầu tiên; bấm Back lần nữa từ đó thì chuyển cho Back của app (màn hình trước, hoặc câu hỏi thoát), nên không bao giờ qua lại giữa trang và rail. Rail mở bằng cách khác thì Back đóng nó. |

## Thanh cố định

Ở trên, thanh menu cố định theo mặc định: nó được vẽ đè lên trang, trang bắt đầu bằng một khối cao bằng thanh (được trao cho `first` ở chỗ của thanh, nên ảnh của một [HeroBanner](/blocks/hero) vẫn chạy lên tới dưới thanh), và các hàng cuộn bên dưới nó.

<tv-preview name="block/nav-layout/fixedBar"></tv-preview>

```tsx
import { NavIconButton } from "@tv-ui/block/top-nav";

<NavLayout
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
  ]}
  active="home"
  onActivate={showSection}
  start={<Wordmark />}
  endAt="edge"
  end={[
    <NavIconButton icon={search} label="Search" onPress={openSearch} />,
    <NavIconButton icon={settings} label="Settings" onPress={openSettings} />,
  ]}
>
  <ContentRail autofocus title="Popular" items={popular} x={64} />
</NavLayout>;
```

- Up từ hàng đầu của trang lên thanh menu, vào tab hiện tại; Down quay lại chỗ focus đã ở trong trang. Cần extension `focusScope` của adapter (các hàm khởi động của `@tv-ui/app` bật sẵn): trang và thanh menu mỗi bên là một `FocusScope`.
- Khi trang ở đỉnh, thanh trong suốt. Khi trang đã cuộn (`onScroll` và `listState` của adapter, do extension `reveal` thêm vào), thanh có nền `colors.background`, hiện dần theo `motion` của theme, để các hàng đi qua bên dưới không lộ qua nhãn của nó. Không có các hook đó thì nền luôn hiện.
- `backdrop={Backdrop}` (từ `@tv-ui/component/backdrop`, với extension `backdrop` của adapter) biến nền đó thành bản làm mờ của trang phía sau thanh với màu phủ của theme; khi GPU không làm mờ được thì là `surface`. Đừng dùng trên TV.
- Chiều cao của thanh được cộng vào `start` của `scrollMargin` (với extension `scrollMargin` của adapter), để hàng có focus dừng ở dưới thanh.
- `endAt="edge"` đặt `end` sát mép phải của thanh (trừ lề hai bên) trong một list riêng: các nút icon tách khỏi các tab. Right từ tab cuối đi tiếp tới chúng. Khi không tab nào là mục hiện tại (mục mà nút đầu tiên của `end` mở, như tìm kiếm), Up từ trang vào nút đầu tiên của `end`, và Left từ đó vào tab cuối.
- Thanh cuộn của trang chạy hết chiều cao stage, và thanh menu cố định được vẽ đè lên phần trên của nó. `scrollBarFull` vẽ thanh cuộn đè lên thanh menu, nên rãnh của nó bắt đầu từ mép trên của stage, cạnh các icon của thanh menu, như thanh cuộn của một trang web cạnh header cố định; con trượt vẫn ứng với cả trang, và chuột kéo được nó từ trên cùng. Dùng trên desktop (`scrollBarFull={isDesktop()}`, từ `@tv-ui/app`); thanh cuộn của điện thoại, chỉ hiện khi trang cuộn, có thể nằm dưới thanh menu, còn TV không có thanh cuộn.
- `fixed={false}` cho thanh như trước: hàng đầu của trang, cuộn đi cùng trang.

## Ngăn kéo trên điện thoại

`drawer={navDrawer()}` (từ `@tv-ui/block/nav-layout/drawer`, tùy chọn: một layout không dùng nó không mang chút code nào của nó) đổi thanh menu trên một stage hẹp, điện thoại cầm dọc (`isNarrow` từ `@tv-ui/core`): các tab vào một ngăn kéo, và thanh hiện `start` bên trái, còn ở mép phải là `end` rồi một nút menu, nút này sát mép. Trên stage rộng hơn và trên TV, thanh giữ các tab.

<tv-preview name="block/nav-layout/drawerUsage"></tv-preview>

```tsx
import { navDrawer } from "@tv-ui/block/nav-layout/drawer";
import { NavIconButton } from "@tv-ui/block/top-nav";

const drawer = navDrawer({
  menuLabel: "Menu",
  closeLabel: "Close menu",
});

<NavLayout
  drawer={drawer}
  items={sections}
  active={section()}
  onActivate={showSection}
  start={<Wordmark />}
  end={[
    <NavIconButton icon={search} label="Search" onPress={openSearch} />,
    <NavIconButton icon={settings} label="Settings" onPress={openSettings} />,
  ]}
>
  …
</NavLayout>;
```

- Nút menu mở ngăn kéo: [Sheet](/components/sheet) có style từ bên trái (`side="left"`, `motion.sheet` của theme, lớp phủ của nó), các mục là các hàng (`icon` của mục trước nhãn), mục hiện tại màu `colors.secondary` và có focus, mục có focus màu focus của theme (không viền, không phóng to).
- Chạm hoặc OK trên một mục gọi `onActivate` và đóng ngăn kéo. Chạm vào lớp phủ, Back và Escape đóng nó và trả focus về nút menu; cú chạm vào lớp phủ không bấm gì phía sau.
- Ngón tay hoặc chuột kéo sang trái, từ bất cứ đâu trên ngăn kéo hay lớp phủ, kéo ngăn kéo theo và làm lớp phủ mờ dần. Thả ra khi đã quá một phần ba chiều rộng, hoặc hất nhanh sang trái, nó đóng với chuyển động thường lệ; nếu không nó trở về chỗ mở. Một cú kéo chủ yếu theo chiều dọc được để cho các list, nên các mục vẫn cuộn được. Cú kéo là [`pull`](/base/sheet#props) của Sheet base.
- Với `onStartPress` của NavLayout, chạm vào `start` trên thanh và vào `header` của ngăn kéo sẽ bấm nó (header còn đóng ngăn kéo).
- Up và Down đi dọc các mục; các phím mũi tên ở lại trong ngăn kéo khi nó mở.
- Trên màn hình không đủ cao cho mọi mục, `header` đứng yên ở trên và các mục cuộn bên dưới nó: ngăn kéo mở ra với mục hiện tại trong tầm nhìn, các phím giữ mục có focus trong tầm nhìn, và vuốt lên hay xuống cuộn các mục; với thanh cuộn mặc định của app thì con lăn cũng vậy.
- `menuButton` vẽ nút theo cách app vẽ các nút khác (nó được trao `label`, `onPress`, `ref`); không có nó thì là một [`NavIconButton`](/blocks/top-nav#icon-buttons) với icon `menu` của bộ kit, giống các nút ở `end`.
- Trên điện thoại, các nút icon của thanh menu là hình vuông 32 pixel CSS (gấp 2 lần cỡ chữ menu, `navButtonSide`), canh giữa trong thanh (thanh giữ nguyên chiều cao), cách nhau 8 pixel CSS (`navButtonGap`).
- `icon` của một mục trong drawer bằng 1,25 lần cỡ chữ của nhãn, nét dày bằng nét chữ của nhãn (`navIconSize`, `navIconStroke`): nó theo cỡ chữ lớn hơn của điện thoại và font của app.
- `backdrop: Backdrop` vẽ ngăn kéo thành bản làm mờ của trang phía sau; khi GPU không làm được thì là `surface`.

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `menuLabel` | `string` | `"Menu"` | Nhãn của nút menu. Một getter theo kịp việc đổi ngôn ngữ. |
| `closeLabel` | `string` | `"Close menu"` | Nhãn của vùng lớp phủ, chạm vào sẽ đóng ngăn kéo. |
| `width` | `number` | 80% stage, tối đa 640 | Chiều rộng của ngăn kéo. |
| `header` | `() => Element` | | Vẽ phía trên các mục: logo. |
| `menuButton` | `(props: NavMenuButtonProps) => Element` | một `NavIconButton` với icon `menu` | Nút menu. |
| `backdrop` | `(props) => Element` | | `Backdrop`: ngăn kéo kính mờ. |

## Focus và phím remote

- **Ở trên**: Up từ hàng đầu lên thanh menu, Down từ thanh menu quay lại (về chỗ focus đã ở, với thanh cố định); Left và Right đi dọc các tab rồi tới `end`. Trên điện thoại với `drawer`, Left và Right đi dọc `end` và nút menu.
- **Bên trái**: Left từ cột đầu của nội dung mở menu (menu nới rộng để hiện nhãn và đẩy trang sang bên), Right quay lại nội dung; Up và Down đi dọc các mục rồi tới `end`, và menu vẫn mở khi `end` có focus.
- **Bên trái, với `rail`**: Left từ cột đầu của nội dung mở rail phủ lên trang, trên mục hiện tại; Up và Down đi dọc các mục, tới `end` rồi tới nút thu/mở; Right, Back hoặc nút thu/mở đóng rail và trả focus về trang.
- Trang cuộn theo focus và kết thúc với khoảng lề hai bên của màn hình (`sideInset` từ `@tv-ui/core`: `spacing.xl` ở bề rộng 1920, `lg` trên máy tính bảng, `spacing.narrow`, 16 px CSS, trên điện thoại) dưới hàng cuối. Với `scrollMargin`, hàng có focus dừng cách đỉnh và đáy màn hình đúng khoảng đó: `scrollMargin={{ start: 96, end: 160 }}` giữ dòng cuối của hàng phía trên và một phần hàng phía dưới trong tầm nhìn.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, các mục của menu và các hàng của trang nhận hover và click như khi đứng riêng; con lăn và thanh cuộn mặc định của app cuộn trang. Trên thanh cố định, click hoặc chạm bấm vào phần tử của thanh, không bao giờ vào hàng bên dưới. Với `drawer`, chạm vào nút menu mở ngăn kéo, chạm vào một mục chọn mục đó, và chạm vào lớp phủ đóng nó; kéo sang trái kéo ngăn kéo theo và, quá một phần ba chiều rộng hoặc hất nhanh, đóng nó. Với `onStartPress`, click hoặc chạm vào `start` (và `header` của ngăn kéo) bấm nó, con trỏ dạng tay hiện trên đó. Với `rail`, nút thu/mở mở và đóng rail, lớp phủ trên trang đóng rail (và không bấm gì phía sau), và các hàng của rail đổi màu nền khi hover, có hiệu ứng bấm và con trỏ dạng tay.

## Trợ năng

Các mục của menu đọc nhãn của chúng, mục hiện tại thêm "current", ở cả hai vị trí.

## Theme token

Các token của [TopNav](/blocks/top-nav) và [SideNav](/blocks/side-nav), thêm `spacing.md` và `spacing.xl`; nền của thanh cố định là `colors.background`, của ngăn kéo là `colors.surface` và lớp phủ của nó là của [Sheet](/components/sheet).
