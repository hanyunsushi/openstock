# Kreeper & Co 金毛资产卡

`components/portfolio/PortfolioAssetCard.tsx` 和 `golden-card.css` 由本项目实现，采用用户确认的黑钛金属、三边原创卷叶雕刻、金毛浮雕和蓝色姓名构图。设计参照 Centurion 卡的布局；顶部字样为 Kreeper & Co，非运通官方字标。

`golden-assets/golden-relief.webp` 为 GPT Image 2 生成的原创金毛雕刻衍生图，原始生成素材与提示词保存在本机设计目录 `work/golden-black-card-20261102/`。`guilloche-frame.svg` 和 `titanium-grain.svg` 为代码生成的原创纹样，可由同目录的 `generate-finishes.mjs` 重建；不含参考照片或其人像。页面继续使用项目已登记许可的本地字体。

卡片倾斜与反光使用 crd-ui 0.13.2，MIT：

MIT License

Copyright (c) 2026 Juan David Garcia Rincon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
