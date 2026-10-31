# 品牌资源来源

用户授权 OpenStock 网站标志与 Console 一致。资源保留原始构图、比例和颜色；OpenStock 的应用名称保持。

| 本项目资源 | Canonical 来源 | SHA-256 |
| --- | --- | --- |
| public/brand/kreeper-logo.png | Console public/kreeper-logo.png | 4f2420a91b7cfb53754a72d652f2300c03b0f67cc5361dc43a114217c6f081ad |
| app/icon.svg | Console public/kreeper-logo-blue-circle.svg | e1acab14d2d96881067ead9deee1d7d52da6faa50296b6f4ee5df32102ae1bfe |

app/favicon.ico 由同一圆形SVG等比生成64px PNG-in-ICO。Kreeper图形为用户自有品牌资源，不来自Apple SF Symbols。

企业Logo按行情供应商的profile.logo或以下公开品牌资源引用，不修改企业图形，也不将企业商标声称为本项目作品或SF Symbols。外部图片不可用时回退公司首字。

- 贵州茅台：https://www.moutaichina.com/mtgf/imageDir/siteIcon.ico
- 腾讯：https://s3-symbol-logo.tradingview.com/tencent--big.svg
- Apple：https://s3-symbol-logo.tradingview.com/apple--big.svg
- Microsoft：https://s3-symbol-logo.tradingview.com/microsoft--big.svg

企业图形及商标权归各权利人所有，引用品牌资源不改变原许可与使用条件。功能图标来源与条款另见SF-SYMBOLS-NOTICE.md。

A股动态标识从TradingView精确交易所/代码及普通股类型元数据解析，图形在服务端转换为64px PNG。ETF采用已核验的基金管理人品牌：159632华安、513500博时、510300华泰柏瑞、159915易方达；管理人标识不表示被跟踪指数或成分公司。华安与华泰柏瑞官网横版标志仅裁取原有图形，不重绘。原始URL、原图及衍生PNG SHA-256、裁取信息见asset-logos-sources.json；其他原有资产仅追加现有PNG摘要，未声称重新下载核验。未知基金管理人不自动套用供应商母公司Logo。

公司、基金与币种图形统一按 `circle-v1` 内容测量适配正圆：保留比例和完整前景，确认的底色铺满；已经适合的64px PNG保留原字节，复杂背景保守缩小。没有按基金代码指定的缩放参数。官网横标裁取仅用于提取原有图形，不能重绘或误配母公司；现有输入、摘要及自动计算记录随asset-logos-sources.json保存，npm run logos:normalize / logos:check支持离线重建与校验。网站主K品牌不参与此流程。
