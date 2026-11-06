import { useEffect, useRef, useState } from 'react'
import { chat, getRecommendations, type RecommendationItem } from '@/lib/api/advisor'
import { formatDateVN } from '@/lib/utils/dateUtils'
import ErrorBanner from '@/components/ui/ErrorBanner'

interface Message {
  role: 'user' | 'assistant'
  text: string
}

const REC_STATUS_LABEL: Record<RecommendationItem['status'], string> = {
  PENDING: 'Chờ tiêm mũi đầu tiên',
  INTERVAL_NOT_MET: 'Đang chờ đủ khoảng cách',
  SERIES_COMPLETED: 'Đã hoàn thành phác đồ',
}

export default function AdvisorChat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'Xin chào! Tôi có thể giúp gì cho bạn về lịch tiêm chủng?' },
  ])
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getRecommendations().then(setRecommendations).catch(() => {})
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages])

  async function handleSend() {
    const text = input.trim()
    if (!text || sending) return
    setMessages((m) => [...m, { role: 'user', text }])
    setInput('')
    setSending(true)
    setError('')
    try {
      const res = await chat({ message: text, sessionId })
      setSessionId(res.sessionId)
      setMessages((m) => [...m, { role: 'assistant', text: res.response }])
    } catch {
      setError('Không thể kết nối trợ lý tư vấn. Vui lòng thử lại sau.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Chat panel */}
      <div className="lg:col-span-2">
        <h1 className="text-2xl font-bold text-gray-900">Tư vấn AI</h1>
        <p className="mt-1 text-sm text-gray-500">Chat với trợ lý tư vấn tiêm chủng.</p>

        <div className="mt-5 flex h-[28rem] flex-col rounded-xl border border-gray-200 bg-white">
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-5">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.role === 'user'
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-gray-100 px-4 py-2.5 text-sm text-gray-500">Đang trả lời...</div>
              </div>
            )}
          </div>

          {error && <ErrorBanner message={error} />}

          <div className="flex gap-2 border-t border-gray-200 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              aria-label="Câu hỏi cho trợ lý tư vấn"
              placeholder="Hỏi về lịch tiêm, phác đồ, phản ứng sau tiêm..."
              className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || sending}
              className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
            >
              Gửi
            </button>
          </div>
        </div>

        <p className="mt-2 text-xs text-gray-500">
          Trợ lý chỉ tư vấn về tiêm chủng, không thay thế chẩn đoán y khoa. Trường hợp phản ứng nặng, hãy đến cơ sở y tế ngay.
        </p>
      </div>

      {/* Recommendations panel */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-widest text-gray-500">Gợi ý cho bạn</h2>
        <div className="mt-3 space-y-2">
          {recommendations.map((rec) => (
            <div key={rec.vaccineId} className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm font-semibold text-gray-900">{rec.vaccineName}</p>
              <p className="mt-0.5 text-xs text-gray-500">{REC_STATUS_LABEL[rec.status]}</p>
              {rec.earliestDate && (
                <p className="mt-1 text-xs text-primary-600">Sớm nhất: {formatDateVN(rec.earliestDate)}</p>
              )}
            </div>
          ))}
          {recommendations.length === 0 && (
            <p className="text-sm text-gray-500">Chưa có gợi ý nào.</p>
          )}
        </div>
      </div>
    </div>
  )
}
