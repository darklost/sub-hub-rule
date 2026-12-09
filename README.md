# sub-hub-rule

Sub-Store 节点重命名脚本（原 `Keywos/rule` 仓库已无法公开访问，此处为备份 + 自用改进版）。

## 文件

| 文件 | 说明 |
|---|---|
| [`rename.js`](rename.js) | 原仓库 `rename.js` 的原样备份（2024-04-05 版，19280 字节，SHA1 `b6d2bb912e4e5f60e8aa8b9732773e5609aeb07c`，与 Internet Archive 多个快照逐字节一致） |
| [`rename.v2.js`](rename.v2.js) | 自用改进版，基于 [Sub-Store 脚本 API](https://sub-store-org.github.io/doc/script/api)，针对本组合订阅的 5 个机场定制 |

## rename.v2.js

行为：

1. 用 `ProxyUtils.getISO()` 识别地区（国旗 / 中文 / 英文 / ISO 代码 / 常见城市都能识别）
2. 丢弃机场塞进节点列表的广告和流量条（剩余流量、套餐到期、官网、客户端下载等）
3. 每个地区重新编号，保留倍率与关键标签（专线 / 家宽 / IEPL / IPLC / GPT / Netflix / 1000M…）
4. 按常用地区优先级排序，输出 `前缀 地区 序号 | 标签`

示例输出：

```
🐲 香港 01 | 2x
🐲 台湾 05 | 专线
💰 香港 01 | 专线
🙄 台湾 01 | 家宽 Gemini
🙄 美国 09 | 0.1x
🔥 香港 06 | 实验 0.2x
🇺🇸 美国 01
```

### 用法

```
https://raw.githubusercontent.com/darklost/sub-hub-rule/main/rename.v2.js#name=🐲
https://cdn.jsdelivr.net/gh/darklost/sub-hub-rule@main/rename.v2.js#name=🐲
```

### 参数

| 参数 | 默认 | 说明 |
|---|---|---|
| `name=` | 空 | 节点名前缀（机场标识） |
| `flag` | 关 | 在国家前加国旗，如 `🐲 🇭🇰 香港 01` |
| `out=en` | 否 | 地区输出英文（HK / US…），默认中文 |
| `unknown=drop` | keep | 无法识别地区时丢弃；默认保留原名 |
| `tagsep=` | `|` | 名称与标签的分隔符 |
| `maxTags=` | 3 | 最多保留几个标签 |
| `nomult` | 关 | 不显示倍率 |
| `show1x` | 关 | 显示 1x（默认只显示非 1x 倍率） |
| `noindex` | 关 | 不显示序号 |
| `one` | 关 | 某地区只有一个节点时省略序号 |
| `notags` | 关 | 不显示标签 |
| `keep=a+b` | 空 | 额外保留关键词（+ 连接） |
| `sort=0` | 排序 | 保持原顺序 |
| `debug` | 关 | 输出处理统计 |

## 原脚本参数（rename.js 备份，仅存档）

`in=` / `out=` / `nm` / `blkey=` / `blgd` / `bl` / `nx` / `blnx` / `clear` / `blpx` / `blockquic` 等，详见文件头注释。
