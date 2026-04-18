import fs from 'fs'
import path from 'path'

const apiKey = process.env.ANTHROPIC_API_KEY
if (!apiKey) {
  console.error('ANTHROPIC_API_KEY が設定されていません')
  process.exit(1)
}

const imagePath = path.join(import.meta.dirname, 'wear.png')
const imageData = fs.readFileSync(imagePath)
const base64 = imageData.toString('base64')

const prompt = `この服の画像を分析して、以下の情報をJSON形式で返してください：

{
  "item": "服のアイテム名",
  "brand": "ブランド名（見えない場合は「不明」）",
  "color": "カラー・柄",
  "condition": "状態の推定（新品同様 / 良好 / 普通 / やや傷あり）",
  "category": "カテゴリー",
  "marketPrice": {
    "new": "新品の相場価格帯（円）",
    "used_high": "中古・美品の相場価格帯（円）",
    "used_low": "中古・一般的な相場価格帯（円）"
  },
  "platforms": ["おすすめ確認プラットフォーム1", "おすすめ確認プラットフォーム2"],
  "notes": "価格に関する補足・アドバイス（100文字以内）"
}

必ずJSONのみで返してください。`

const res = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/png', data: base64 } },
        { type: 'text', text: prompt },
      ],
    }],
  }),
})

const data = await res.json()
if (!res.ok) {
  console.error('APIエラー:', JSON.stringify(data, null, 2))
  process.exit(1)
}

const raw = data.content[0].text.replace(/^```[^\n]*\n?/m, '').replace(/```$/m, '').trim()
const result = JSON.parse(raw)
console.log('\n=== 解析結果 ===\n')
console.log(`アイテム  : ${result.item}`)
console.log(`ブランド  : ${result.brand}`)
console.log(`カラー    : ${result.color}`)
console.log(`カテゴリー: ${result.category}`)
console.log(`状態推定  : ${result.condition}`)
console.log('\n--- 相場価格 ---')
console.log(`新品       : ${result.marketPrice.new}`)
console.log(`中古・美品 : ${result.marketPrice.used_high}`)
console.log(`中古・一般 : ${result.marketPrice.used_low}`)
console.log('\n確認サイト:', result.platforms.join(' / '))
console.log('\nアドバイス:', result.notes)
