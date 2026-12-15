# 孔德曦 · IP 编导作品集

**在线作品集**　[https://larry2075.github.io/kongdexi-personal-website/](https://larry2075.github.io/kongdexi-personal-website/)

## 本地预览

网站是一个独立的静态目录。可直接打开 `dist/index.html`，无需安装依赖或构建。也可以在项目根目录启动只在本机访问的预览。

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

预览地址为 [http://127.0.0.1:8765/](http://127.0.0.1:8765/)。本地内容含个人照片、联系方式和项目资料。网站发布与预览分开进行。

## 内容与维护

- `dist/index.html` 包含全屏近照、滚动姓名、三部代表作品、五条补充作品、编导现场、项目成果、自制工具及联系方式。姓名旁的红色字为装饰字标。横幅每 32 秒循环一次，离开首屏或切换到后台时暂停。
- `dist/intro.js` 保留多语言问候和弧形揭幕。可跳过、按 Esc 退出或从页尾重播。开启减少动态效果或直接定位到章节会跳过开场。
- `dist/motion.js` 负责首页视差、姓名横幅暂停与续播、导航、分镜翻阅、原始资料查看、介绍片播放、联系方式复制和延迟载入。
- `dist/frames.js` 收录三条原片的 36 张分镜对应的口播节选和编导说明。时间为参考位置，逐镜说明结合分镜脚本和实拍画面整理。
- `dist/style.css` 包含电脑、平板、手机和减少动态效果的样式。
- `dist/assets/` 保存网页使用的 WebP、AVIF 和 SVG。分镜缩略图每片合用一张小图，只为选中的镜头载入对应大图。
- `dist/assets/films/` 存放 Violet 与重庆街头的 20 秒介绍片。两支网页用的 H.264 / AAC 文件合计约 3.30 MB。点击封面才会创建播放器，切到后台会暂停，关闭会卸载视频。Violet 封面沿用工作台截图，可通过「查看截图」单独放大。
- `dist/research/index.html` 是飞书作品集附件的网页阅读版，保留四个对标账号的分析及原片链接，可直接在本地阅读。

[编导现场](https://larry2075.github.io/kongdexi-personal-website/#process) 按选题、分镜、实拍和归档排列。每项手记用 `data-note` 关联配图，调整顺序时请同时核对首项的预览图与文案。

[自制工具](https://larry2075.github.io/kongdexi-personal-website/#lab) 可直接播放两支介绍片。抖音原片、Violet 仓库和重庆场景在点击相应链接时才访问外站。站内不依赖飞书登录或临时图片地址。请使用支持 AVIF 的现代浏览器。

## 核对数据

三条代表作的互动数取自《作品集》内保留的平台截图。账号粉丝规模、在职期间团队产出和 2026 年 10–11 月个人主导作品分别统计。年龄占比和偏好以抖音粉丝画像截图为准。商业合作的刊例报价不代表个人收入。

## 发布与历史版本

- [GitHub Pages](https://larry2075.github.io/kongdexi-personal-website/) 通过 `.github/workflows/pages.yml` 部署。推送包含 `dist/` 改动的 `main` 分支会更新公开网站。
- [Sites](https://kongdexi.happypixie20.chatgpt.site) 沿用独立的发布流程，配置在 `.openai/hosting.json`。
- 早期名片、小车和旧个人页可从 `local-archive/` 或 Git 历史查看。预览目录只包含作品集。

验证脚本语法可在根目录运行以下命令。

```sh
node --check dist/intro.js
node --check dist/motion.js
node --check dist/frames.js
```
