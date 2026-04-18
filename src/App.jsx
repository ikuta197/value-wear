import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Upload, Camera, RotateCcw, ArrowRight, Sparkles,
  TrendingUp, ShoppingBag, Tag, AlertCircle, Loader2,
  ChevronRight, Settings2
} from 'lucide-react'

const PROMPT = `この服の画像を分析して、以下の情報をJSON形式で返してください：

{
  "item": "服のアイテム名（例：テーラードジャケット、デニムジーンズ）",
  "brand": "ブランド名（見えない場合は「不明」）",
  "color": "カラー・柄",
  "condition": "状態の推定（新品同様 / 良好 / 普通 / やや傷あり）",
  "category": "カテゴリー（トップス / ボトムス / アウター / シューズ / バッグ / アクセサリー）",
  "marketPrice": {
    "new": "新品の相場価格帯（円）",
    "used_high": "中古・美品の相場価格帯（円）",
    "used_low": "中古・一般的な相場価格帯（円）"
  },
  "platforms": ["おすすめ確認プラットフォーム1", "おすすめ確認プラットフォーム2"],
  "notes": "価格に関する補足・アドバイス（100文字以内）"
}

必ずJSONのみで返してください。マークダウンのコードブロックは不要です。`

export default function App() {
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_ANTHROPIC_API_KEY || '')
  const [showApiInput, setShowApiInput] = useState(!import.meta.env.VITE_ANTHROPIC_API_KEY)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setImage(file)
    setResult(null)
    setError(null)
    const reader = new FileReader()
    reader.onload = (e) => setImagePreview(e.target.result)
    reader.readAsDataURL(file)
  }

  const analyze = async () => {
    if (!image || !apiKey) { setError(apiKey ? '画像を選択してください' : 'APIキーを入力してください'); return }
    setLoading(true)
    setError(null)
    try {
      const base64 = await toBase64(image)
      const apiUrl = import.meta.env.DEV
        ? '/anthropic/v1/messages'
        : 'https://api.anthropic.com/v1/messages'
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'x-api-key': apiKey, 'anthropic-version': '2023-06-01',
          'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001', max_tokens: 1024,
          messages: [{ role: 'user', content: [
            { type: 'image', source: { type: 'base64', media_type: image.type, data: base64 } },
            { type: 'text', text: PROMPT },
          ]}],
        }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || `APIエラー: ${res.status}`) }
      const data = await res.json()
      const raw = data.content[0].text.replace(/^```[^\n]*\n?/m, '').replace(/```$/m, '').trim()
      setResult(JSON.parse(raw))
    } catch (e) {
      setError(e instanceof SyntaxError ? '解析に失敗しました。もう一度お試しください。' : e.message)
    } finally { setLoading(false) }
  }

  const toBase64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result.split(',')[1])
    r.onerror = reject
    r.readAsDataURL(file)
  })

  const reset = () => { setImage(null); setImagePreview(null); setResult(null); setError(null) }

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-5xl mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs font-bold">V</div>
            <span className="font-semibold tracking-tight">ValueWear</span>
            <Badge variant="secondary" className="text-[10px] hidden sm:inline-flex">AI相場診断</Badge>
          </div>
          {!showApiInput
            ? <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={() => setShowApiInput(true)}>
                <Settings2 className="h-3.5 w-3.5" />設定
              </Button>
            : <div className="flex items-center gap-2">
                <Input type="password" placeholder="sk-ant-..." value={apiKey} onChange={e => setApiKey(e.target.value)} className="h-8 w-56 text-sm" />
                <Button size="sm" disabled={!apiKey} onClick={() => setShowApiInput(false)}>保存</Button>
              </div>
          }
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10">
        {!imagePreview ? (
          <div className="space-y-8">
            {/* Hero */}
            <div className="text-center space-y-3 pt-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
                <Sparkles className="h-3 w-3" />AI搭載 — 写真1枚で即時診断
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">服の相場を<br className="sm:hidden" /><span className="text-muted-foreground">すぐに調べる</span></h1>
              <p className="text-muted-foreground max-w-md mx-auto text-sm">服の写真を撮るだけで、新品・中古の相場価格をAIが瞬時に分析します。</p>
            </div>

            {/* Upload area */}
            <div
              className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all cursor-pointer p-16 gap-4 ${dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'}`}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]) }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => fileInputRef.current.click()}
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                <Upload className="h-7 w-7 text-muted-foreground" />
              </div>
              <div className="text-center space-y-1">
                <p className="font-semibold">ここに画像をドロップ</p>
                <p className="text-sm text-muted-foreground">またはクリックして選択 · JPG, PNG, WEBP</p>
              </div>
              <Button variant="outline" className="gap-2" onClick={e => { e.stopPropagation(); cameraInputRef.current.click() }}>
                <Camera className="h-4 w-4" />カメラで撮影
              </Button>
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={e => handleFile(e.target.files[0])} />
              <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={e => handleFile(e.target.files[0])} />
            </div>

            {/* Feature cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { icon: Sparkles, title: 'AI即時解析', desc: 'Claude AIが服の特徴を自動認識', color: 'text-violet-500' },
                { icon: TrendingUp, title: '3段階の相場', desc: '新品・中古美品・中古一般を表示', color: 'text-blue-500' },
                { icon: ShoppingBag, title: 'サイト案内', desc: 'メルカリ・ZOZOTOWN等を提案', color: 'text-emerald-500' },
              ].map(({ icon: Icon, title, desc, color }) => (
                <Card key={title} className="border shadow-none">
                  <CardContent className="pt-6 pb-5 space-y-2">
                    <Icon className={`h-5 w-5 ${color}`} />
                    <p className="font-semibold text-sm">{title}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Left: image */}
            <div className="lg:col-span-2 space-y-3">
              <div className="overflow-hidden rounded-2xl bg-muted aspect-[3/4]">
                <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
              </div>
              <Button variant="outline" className="w-full gap-2" onClick={reset}>
                <RotateCcw className="h-4 w-4" />別の写真を選ぶ
              </Button>
            </div>

            {/* Right: result or prompt */}
            <div className="lg:col-span-3 space-y-5">
              {!result && !loading && !error && (
                <Card className="shadow-none">
                  <CardContent className="pt-8 pb-8 flex flex-col items-start gap-4">
                    <div className="space-y-1">
                      <h2 className="text-2xl font-bold tracking-tight">準備完了</h2>
                      <p className="text-sm text-muted-foreground">ボタンを押すとAIが相場を診断します</p>
                    </div>
                    <Button size="lg" className="gap-2" onClick={analyze}>
                      相場を診断する<ArrowRight className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              )}

              {loading && (
                <Card className="shadow-none">
                  <CardContent className="py-16 flex flex-col items-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">AIが解析中です...</p>
                  </CardContent>
                </Card>
              )}

              {error && (
                <Card className="border-destructive/50 shadow-none">
                  <CardContent className="pt-5 pb-5 flex items-center gap-3 text-destructive">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <p className="text-sm">{error}</p>
                  </CardContent>
                </Card>
              )}

              {result && <ResultCard data={result} />}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t mt-20 py-6 text-center text-xs text-muted-foreground">
        ValueWear — 価格はAIによる推定です。実際の相場は各プラットフォームでご確認ください。
      </footer>
    </div>
  )
}

const conditionVariant = {
  '新品同様': 'default',
  '良好': 'secondary',
  '普通': 'outline',
  'やや傷あり': 'destructive',
}

function ResultCard({ data }) {
  return (
    <div className="space-y-5">
      {/* Item header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">{data.category}</Badge>
          <Badge variant={conditionVariant[data.condition] ?? 'outline'} className="text-xs">{data.condition}</Badge>
        </div>
        <h2 className="text-2xl font-bold tracking-tight">{data.item}</h2>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {data.brand !== '不明' && <span className="flex items-center gap-1"><Tag className="h-3.5 w-3.5" />{data.brand}</span>}
          <span>{data.color}</span>
        </div>
      </div>

      <Separator />

      {/* Price cards */}
      <div className="space-y-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">現在の相場</p>
        <div className="grid grid-cols-3 gap-3">
          <Card className="shadow-none">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">新品</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <p className="text-sm font-bold leading-tight">{data.marketPrice?.new}</p>
            </CardContent>
          </Card>
          <Card className="shadow-none border-primary">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">中古・美品</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <p className="text-sm font-bold leading-tight">{data.marketPrice?.used_high}</p>
            </CardContent>
          </Card>
          <Card className="shadow-none">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">中古・一般</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <p className="text-sm font-bold leading-tight">{data.marketPrice?.used_low}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Platforms */}
      {data.platforms?.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">相場確認サイト</p>
          <div className="flex flex-wrap gap-2">
            {data.platforms.map((p, i) => (
              <Badge key={i} variant="secondary" className="cursor-default gap-1">
                {p}<ChevronRight className="h-3 w-3" />
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {data.notes && (
        <Card className="shadow-none bg-muted/40 border-0">
          <CardContent className="pt-4 pb-4 px-4 flex gap-3">
            <Sparkles className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground leading-relaxed">{data.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
