import { useState, useRef } from 'react'
import './App.css'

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

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const analyze = async () => {
    if (!image || !apiKey) {
      setError(apiKey ? '画像を選択してください' : 'APIキーを入力してください')
      return
    }
    setLoading(true)
    setError(null)

    try {
      const base64 = await toBase64(image)
      const mediaType = image.type

      const response = await fetch('/anthropic/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 1024,
          messages: [{
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
              { type: 'text', text: PROMPT },
            ],
          }],
        }),
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.error?.message || `APIエラー: ${response.status}`)
      }

      const data = await response.json()
      const raw = data.content[0].text.replace(/^```[^\n]*\n?/m, '').replace(/```$/m, '').trim()
      setResult(JSON.parse(raw))
    } catch (e) {
      setError(e instanceof SyntaxError ? '解析結果の読み取りに失敗しました。もう一度お試しください。' : e.message)
    } finally {
      setLoading(false)
    }
  }

  const toBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

  const reset = () => {
    setImage(null)
    setImagePreview(null)
    setResult(null)
    setError(null)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-mark">V</span>
            <span className="logo-text">VALUEWEAR</span>
          </div>
          <p className="tagline">AI価格診断 — あなたの服の相場を瞬時に</p>
        </div>

        {showApiInput && (
          <div className="api-bar">
            <div className="api-bar-inner">
              <input
                type="password"
                placeholder="Anthropic API キーを入力"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <button onClick={() => setShowApiInput(false)} disabled={!apiKey}>
                設定する
              </button>
            </div>
          </div>
        )}

        {!showApiInput && (
          <button className="api-change" onClick={() => setShowApiInput(true)}>
            APIキーを変更
          </button>
        )}
      </header>

      <main className="main">
        {!imagePreview ? (
          <section className="upload-section">
            <div
              className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => fileInputRef.current.click()}
            >
              <div className="drop-content">
                <div className="drop-icon-wrap">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <h2>服の写真をアップロード</h2>
                <p>ドラッグ＆ドロップ、またはクリックして選択</p>
                <span className="format-hint">JPG · PNG · WEBP 対応</span>
              </div>

              <button
                className="btn-camera"
                onClick={(e) => { e.stopPropagation(); cameraInputRef.current.click() }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
                カメラで撮影
              </button>

              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={(e) => handleFile(e.target.files[0])} />
              <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => handleFile(e.target.files[0])} />
            </div>

            <div className="feature-row">
              {[
                { icon: '⚡', title: '即時診断', desc: 'AIが数秒で解析' },
                { icon: '📊', title: '3段階の相場', desc: '新品・中古美品・一般' },
                { icon: '🛒', title: '購入サイト提案', desc: 'メルカリ等を案内' },
              ].map(f => (
                <div className="feature-item" key={f.title}>
                  <span className="feature-icon">{f.icon}</span>
                  <strong>{f.title}</strong>
                  <span>{f.desc}</span>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="result-section">
            <div className="result-layout">
              <div className="result-image-col">
                <div className="image-frame">
                  <img src={imagePreview} alt="服のプレビュー" />
                </div>
                <button className="btn-reset" onClick={reset}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.95"/>
                  </svg>
                  別の写真を選ぶ
                </button>
              </div>

              <div className="result-detail-col">
                {!result && !loading && !error && (
                  <div className="analyze-prompt">
                    <h2>準備完了</h2>
                    <p>ボタンを押してAIが相場を診断します</p>
                    <button className="btn-analyze" onClick={analyze}>
                      相場を診断する
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                      </svg>
                    </button>
                  </div>
                )}

                {loading && (
                  <div className="loading">
                    <div className="loading-ring"><div/><div/><div/><div/></div>
                    <p>AIが解析中...</p>
                  </div>
                )}

                {error && (
                  <div className="error-box">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    {error}
                  </div>
                )}

                {result && <ResultDetail data={result} onAnalyzeAgain={analyze} />}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>VALUEWEAR — 価格はAIによる推定です。実際の相場は各プラットフォームでご確認ください。</p>
      </footer>
    </div>
  )
}

function ResultDetail({ data }) {
  const conditionColor = {
    '新品同様': '#16a34a',
    '良好': '#2563eb',
    '普通': '#d97706',
    'やや傷あり': '#dc2626',
  }
  const color = conditionColor[data.condition] || '#6b7280'

  return (
    <div className="result-detail">
      <div className="result-header">
        <span className="result-category">{data.category}</span>
        <h2 className="result-item">{data.item}</h2>
        {data.brand !== '不明' && <p className="result-brand">{data.brand}</p>}
        <div className="result-meta">
          <span className="meta-chip">{data.color}</span>
          <span className="meta-chip condition" style={{ '--c': color }}>{data.condition}</span>
        </div>
      </div>

      <div className="price-block">
        <p className="price-block-title">現在の相場</p>
        <div className="price-cards">
          <div className="price-card">
            <span className="pc-label">新品</span>
            <span className="pc-price">{data.marketPrice?.new}</span>
          </div>
          <div className="price-card featured">
            <span className="pc-label">中古・美品</span>
            <span className="pc-price">{data.marketPrice?.used_high}</span>
          </div>
          <div className="price-card">
            <span className="pc-label">中古・一般</span>
            <span className="pc-price">{data.marketPrice?.used_low}</span>
          </div>
        </div>
      </div>

      {data.platforms?.length > 0 && (
        <div className="platforms-block">
          <p className="section-label">相場確認サイト</p>
          <div className="platform-list">
            {data.platforms.map((p, i) => (
              <span key={i} className="platform-chip">{p}</span>
            ))}
          </div>
        </div>
      )}

      {data.notes && (
        <div className="notes-block">
          <p className="section-label">AIアドバイス</p>
          <p className="notes-text">{data.notes}</p>
        </div>
      )}
    </div>
  )
}
