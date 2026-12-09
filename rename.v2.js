/**
 * sub-hub-rule · rename.v2.js
 * 面向本组合订阅（🐲飞龙 / 💰一元 / 🙄白嫖 / 🔥火花云 / 🇺🇸自建）的节点重命名脚本。
 * 遵循 Sub-Store 脚本 API：async function operator(proxies, targetPlatform, context)
 *
 * 行为：
 *   1. 用 ProxyUtils.getISO() 识别国家/地区（支持国旗、中文、英文、ISO 代码、常见城市）
 *   2. 丢弃机场塞进节点列表的广告/流量条（剩余流量、套餐到期、官网、客户端下载等）
 *   3. 每个地区重新编号，保留倍率与关键标签（专线/家宽/IEPL/GPT/Netflix/1000M…）
 *   4. 按地区优先级排序，输出「前缀 地区 序号 | 标签」
 *
 * 参数（编辑页「参数」或 URL # 后，均可省略）：
 *   name=🐲        节点名前缀（机场标识）
 *   flag           在国家前加国旗
 *   out=en         地区输出英文（默认中文）
 *   unknown=drop   无法识别地区时的处理：keep(默认) / drop
 *   tagsep=|       名称与标签的分隔符，默认 "|"
 *   maxTags=3      最多保留几个标签，默认 3
 *   nomult         不显示倍率
 *   show1x         显示 1x 倍率（默认隐藏，只显示非 1x）
 *   noindex        不显示序号
 *   one            某地区只有一个节点时省略序号
 *   notags         不显示标签
 *   keep=a+b       额外保留的关键词（+ 连接）
 *   sort=0         保持原顺序，不排序
 *   debug          输出处理统计
 */

const ISO_ZH = {
  HK: '香港', TW: '台湾', MO: '澳门', CN: '中国',
  JP: '日本', SG: '新加坡', KR: '韩国', KP: '朝鲜', MN: '蒙古',
  US: '美国', CA: '加拿大', MX: '墨西哥', BR: '巴西', AR: '阿根廷', CL: '智利',
  CO: '哥伦比亚', PE: '秘鲁', UY: '乌拉圭', VE: '委内瑞拉', EC: '厄瓜多尔',
  PA: '巴拿马', CR: '哥斯达黎加', DO: '多米尼加', PR: '波多黎各', CU: '古巴',
  GB: '英国', IE: '爱尔兰', FR: '法国', DE: '德国', NL: '荷兰', BE: '比利时',
  LU: '卢森堡', CH: '瑞士', AT: '奥地利', IT: '意大利', ES: '西班牙', PT: '葡萄牙',
  SE: '瑞典', NO: '挪威', FI: '芬兰', DK: '丹麦', IS: '冰岛', PL: '波兰',
  CZ: '捷克', SK: '斯洛伐克', HU: '匈牙利', RO: '罗马尼亚', BG: '保加利亚',
  RS: '塞尔维亚', HR: '克罗地亚', SI: '斯洛文尼亚', LT: '立陶宛', LV: '拉脱维亚',
  EE: '爱沙尼亚', UA: '乌克兰', BY: '白俄罗斯', GR: '希腊', MT: '马耳他',
  CY: '塞浦路斯', MD: '摩尔多瓦', AL: '阿尔巴尼亚', MK: '北马其顿',
  RU: '俄罗斯', TR: '土耳其', AE: '阿联酋', SA: '沙特', QA: '卡塔尔', KW: '科威特',
  BH: '巴林', OM: '阿曼', JO: '约旦', IL: '以色列', LB: '黎巴嫩', IR: '伊朗', IQ: '伊拉克',
  IN: '印度', PK: '巴基斯坦', BD: '孟加拉', LK: '斯里兰卡', NP: '尼泊尔',
  TH: '泰国', VN: '越南', MY: '马来西亚', ID: '印尼', PH: '菲律宾',
  KH: '柬埔寨', LA: '老挝', MM: '缅甸', BN: '文莱', KZ: '哈萨克斯坦',
  AU: '澳大利亚', NZ: '新西兰', FJ: '斐济',
  EG: '埃及', ZA: '南非', NG: '尼日利亚', KE: '肯尼亚', MA: '摩洛哥',
  GH: '加纳', TZ: '坦桑尼亚', ET: '埃塞俄比亚', DZ: '阿尔及利亚', TN: '突尼斯',
}

// 输出排序：常用地区靠前，其余按 ISO 字典序
const ORDER = [
  'HK', 'TW', 'MO', 'JP', 'SG', 'KR', 'US', 'CA', 'GB', 'DE', 'FR', 'NL',
  'AU', 'NZ', 'RU', 'TR', 'AE', 'SA', 'IN', 'TH', 'VN', 'MY', 'ID', 'PH',
]

// 机场塞进节点列表的广告/流量条
const JUNK_RE = /(剩余流量|距离下次|套餐到期|到期时间|流量重置|重置剩余|官网|网址|客服|群组|订阅地址|客户端|更换客户端|更换设备|试用|购买|续费|https?:\/\/|www\.)/i

// 标签识别：顺序即优先级
const TAG_RULES = [
  [/专线/, '专线'],
  [/\b(iepl)\b/i, 'IEPL'],
  [/\b(iplc)\b/i, 'IPLC'],
  [/\b(bgp)\b/i, 'BGP'],
  [/家宽/, '家宽'],
  [/直连/, '直连'],
  [/中转/, '中转'],
  [/实验/, '实验'],
  [/流媒体/, '流媒体'],
  [/游戏/, '游戏'],
  [/(chat)?gpt/i, 'GPT'],
  [/gemini/i, 'Gemini'],
  [/(netflix|奈飞|\bnf\b)/i, 'Netflix'],
  [/(disney|迪士尼)/i, 'Disney'],
  [/(youtube|油管)/i, 'YouTube'],
  [/tiktok/i, 'TikTok'],
  [/(^|[^a-z])hy(\d|\b)/i, 'HY'],
  [/(\d{3,4})\s*m\b/i, 'M'],
]

const DEFAULT_ARGS = {
  name: '',
  flag: false,
  out: 'zh',
  unknown: 'keep',
  tagsep: '|',
  maxTags: 3,
  sep: ' ',
}

function on(v) {
  return v === true || v === '' || v === '1' || v === 'true' || v === 'on' || v === 'yes'
}

function safeISO(name) {
  try {
    const iso = ProxyUtils.getISO(name)
    return typeof iso === 'string' ? iso.toUpperCase() : ''
  } catch (e) {
    return ''
  }
}

function stripEmoji(s) {
  return String(s)
    .replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D]/gu, ' ')
}

function getMultiplier(name) {
  const m = String(name).match(/(\d+(?:\.\d+)?)\s*(?:x|×|倍)/i)
  if (!m) return ''
  const n = parseFloat(m[1])
  if (!isFinite(n) || n <= 0) return ''
  return (Number.isInteger(n) ? String(n) : String(n)) + 'x'
}

function collectTags(name, extra) {
  const text = stripEmoji(name)
  const tags = []
  for (const [re, tag] of TAG_RULES) {
    const m = text.match(re)
    if (!m) continue
    if (tag === 'M') tags.push(m[1] + 'M')
    else if (!tags.includes(tag)) tags.push(tag)
  }
  for (const kw of extra) {
    if (kw && text.toLowerCase().includes(kw.toLowerCase()) && !tags.includes(kw)) tags.push(kw)
  }
  return tags
}

async function operator(proxies = [], targetPlatform, context) {
  if (!Array.isArray(proxies) || proxies.length === 0) return proxies

  const rawArgs = (typeof $arguments === 'object' && $arguments) ? $arguments : {}
  const args = { ...DEFAULT_ARGS, ...rawArgs }
  const prefix = String(args.name || '').trim()
  const flagOn = on(args.flag)
  const outEn = String(args.out || 'zh').toLowerCase() === 'en'
  const dropUnknown = String(args.unknown || 'keep').toLowerCase() === 'drop'
  const sep = String(args.sep || ' ')
  const tagsep = String(args.tagsep || '|')
  const maxTags = Math.max(0, parseInt(args.maxTags ?? 3, 10) || 3)
  const keepKw = String(args.keep || '').split('+').map(s => s.trim()).filter(Boolean)
  const withIndex = !on(args.noindex)
  const omitOne = on(args.one)
  const showMult = !on(args.nomult)
  const show1x = on(args.show1x)
  const sortOn = !(String(args.sort) === '0' || String(args.sort) === 'false')
  const debug = on(args.debug)

  const items = []

  for (const proxy of proxies) {
    let name = String(proxy?.name ?? '').trim()
    if (!name) continue

    // 幂等：去掉已经加上的前缀，避免重复执行时层层叠加
    if (prefix && name.startsWith(prefix + sep)) name = name.slice(prefix.length + sep.length).trim()

    let iso = safeISO(name)
    const known = !!iso && iso !== 'EXP'
    if (!known) {
      if (JUNK_RE.test(name)) continue
      if (dropUnknown) continue
      iso = ''
    }

    const mult = getMultiplier(name)
    const tags = on(args.notags) ? [] : collectTags(name, keepKw).slice(0, maxTags)

    items.push({ proxy, name, iso, mult, tags })
  }

  // 每个地区重新编号
  const counters = new Map()
  for (const it of items) {
    const key = it.iso || '__'
    counters.set(key, (counters.get(key) || 0) + 1)
    it.index = counters.get(key)
  }

  if (sortOn) {
    const rank = iso => {
      const i = ORDER.indexOf(iso)
      return i === -1 ? ORDER.length + (iso || 'ZZ').charCodeAt(0) : i
    }
    items.sort((a, b) => (rank(a.iso) - rank(b.iso)) || (a.index - b.index))
  }

  const total = new Map()
  for (const it of items) total.set(it.iso || '__', (total.get(it.iso || '__') || 0) + 1)

  return items.map(it => {
    let head
    if (it.iso) {
      const country = outEn ? it.iso : (ISO_ZH[it.iso] || it.iso)
      let flag = ''
      if (flagOn) {
        try { flag = ProxyUtils.getFlag(it.name) || '' } catch (e) { flag = '' }
      }
      head = flag ? flag + ' ' + country : country
    } else {
      head = stripEmoji(it.name).replace(/[\s\-_|·]+/g, ' ').replace(/\s*\d+\s*$/, '').trim() || it.name
    }

    if (withIndex && !(omitOne && total.get(it.iso || '__') === 1)) {
      head += ' ' + String(it.index).padStart(2, '0')
    }

    const tail = [...it.tags]
    if (showMult && it.mult && (show1x || it.mult !== '1x')) tail.push(it.mult)

    let name = prefix ? prefix + sep + head : head
    if (tail.length) name += ' ' + tagsep + ' ' + tail.join(' ')
    return { ...it.proxy, name }
  })
}
