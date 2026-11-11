import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Info, Send, Syringe, type LucideIcon } from 'lucide-react'
import { chat, getRecommendations, type RecommendationItem } from '@/lib/api/advisor'
import { formatDateVN } from '@/lib/utils/dateUtils'
import { Badge, type Tone } from '@/components/domain/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

interface Message {
  role: 'user' | 'assistant'
  text: string
}

type RecStatus = RecommendationItem['status']

// Same wording and icons as the Home screen: icon + text + colour.
const REC_STATUS: Record<RecStatus, { label: string; Icon: LucideIcon; tone: Tone }> = {
  PENDING:          { label: 'Chờ tiêm mũi đầu tiên',   Icon: Syringe,      tone: 'neutral' },
  INTERVAL_NOT_MET: { label: 'Đang chờ đủ khoảng cách', Icon: Clock,        tone: 'warning' },
  SERIES_COMPLETED: { label: 'Đã hoàn thành phác đồ',   Icon: CheckCircle2, tone: 'success' },
}

const STARTERS = ['Sau tiêm bị sốt thì làm gì?', 'Mũi tiếp theo khi nào?', 'Cần mang gì khi đi tiêm?']

export default function AdvisorChat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'Xin chào! Tôi có thể giúp gì cho bạn về lịch tiêm chủng?' },
  ])
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([])
  const [recLoading, setRecLoading] = useState(true)
  const [recFailed, setRecFailed] = useState(false)
  const [recReload, setRecReload] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Tư vấn AI – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setRecLoading(true)
    setRecFailed(false)
    getRecommendations()
      .then(setRecommendations)
      .catch(() => setRecFailed(true))
      .finally(() => setRecLoading(false))
  }, [recReload])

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
      // Take the unsent question back out of the conversation and into the input, so it is not lost.
      setMessages((m) => m.slice(0, -1))
      setInput(text)
      setError('Chưa gửi được câu hỏi của bạn. Kiểm tra mạng rồi bấm Gửi lại.')
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void handleSend()
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Chat panel */}
      <div className="lg:col-span-2">
        <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Tư vấn AI</h1>
        <p className="mt-1 text-base text-gray-500">Hỏi trợ lý về lịch tiêm, phác đồ và phản ứng sau tiêm.</p>

        {/* Medical disclaimer first: the most important message on this screen */}
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-info-line bg-info-soft px-4 py-3 text-base text-gray-700">
          <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
          <span>
            Trợ lý chỉ tư vấn về tiêm chủng, không thay thế chẩn đoán y khoa.{' '}
            <strong className="font-semibold text-gray-900">Nếu có phản ứng nặng sau tiêm, hãy đến cơ sở y tế ngay.</strong>
          </span>
        </p>

        <div className="mt-4 flex h-[55dvh] min-h-80 flex-col rounded-xl border border-gray-200 bg-white lg:h-[32rem]">
          {/* Conversation: announced politely as new messages arrive */}
          <div
            ref={scrollRef}
            role="log"
            aria-label="Cuộc trò chuyện với trợ lý"
            aria-live="polite"
            aria-relevant="additions"
            tabIndex={0}
            className="flex-1 space-y-4 overflow-y-auto p-4 lg:p-5"
          >
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                {/* Speaker is stated in words, not only by side and colour */}
                <p className="mb-1 text-sm font-medium text-gray-500">{m.role === 'user' ? 'Bạn' : 'Trợ lý'}</p>
                <div
                  className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-base lg:max-w-[80%] ${
                    m.role === 'user' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex flex-col items-start">
                <p className="mb-1 text-sm font-medium text-gray-500">Trợ lý</p>
                <div className="rounded-2xl bg-gray-100 px-4 py-2.5 text-base text-gray-700">Đang trả lời…</div>
              </div>
            )}
          </div>

          {messages.length === 1 && !sending && (
            <div className="flex flex-wrap gap-2 px-3 pb-3">
              {STARTERS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => { setInput(q); inputRef.current?.focus() }}
                  className="min-h-11 rounded-full border border-gray-400 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="px-3 pb-3">
              <ErrorBanner message={error} />
            </div>
          )}

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-gray-200 p-3">
            <label htmlFor="advisor-input" className="sr-only">Câu hỏi cho trợ lý tư vấn</label>
            <input
              id="advisor-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-describedby="advisor-send-hint"
              placeholder="Nhập câu hỏi của bạn"
              autoComplete="off"
              className="min-h-12 min-w-0 flex-1 rounded-lg border border-gray-400 bg-white px-4 text-base placeholder:text-gray-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 text-base font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
            >
              <Send size={18} strokeWidth={1.75} aria-hidden="true" />
              Gửi
            </button>
          </form>
        </div>
        <p id="advisor-send-hint" className="mt-2 min-h-5 text-sm text-gray-500">
          {!input.trim() && !sending ? 'Nhập câu hỏi để bật nút Gửi.' : ''}
        </p>

      </div>

      {/* Recommendations panel */}
      <section aria-labelledby="advisor-recs">
        <h2 id="advisor-recs" className="text-xl font-semibold text-gray-900">Gợi ý cho bạn</h2>
        <div className="mt-3">
          {recLoading && <LoadingState label="Đang tải gợi ý…" rows={2} />}

          {!recLoading && recFailed && (
            <ErrorBanner message="Không tải được gợi ý. Kiểm tra mạng rồi thử lại." onRetry={() => setRecReload((k) => k + 1)} />
          )}

          {!recLoading && !recFailed && recommendations.length === 0 && (
            <div>
              <EmptyState title="Chưa có gợi ý nào." hint="Gợi ý sẽ xuất hiện khi bạn có lịch tiêm cần theo dõi." />
              <Link
                to="/citizen/vaccines"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline"
              >
                Xem danh sách vắc xin
              </Link>
            </div>
          )}

          {!recLoading && !recFailed && recommendations.length > 0 && (
            <ul className="space-y-3">
              {recommendations.map((rec) => {
                const { label, Icon, tone } = REC_STATUS[rec.status]
                return (
                  <li key={rec.vaccineId} className="rounded-xl border border-gray-200 bg-white p-4">
                    <p className="text-lg font-semibold text-gray-900">{rec.vaccineName}</p>
                    <Badge label={label} tone={tone} Icon={Icon} className="mt-2" />
                    {rec.earliestDate && (
                      <p className="mt-2 text-base font-medium text-gray-900">
                        Có thể tiêm mũi tiếp từ {formatDateVN(rec.earliestDate)}
                      </p>
                    )}
                    {rec.status === 'PENDING' && (
                      <Link
                        to={`/citizen/book?vaccineId=${rec.vaccineId}`}
                        aria-label={`Đặt lịch tiêm ${rec.vaccineName}`}
                        className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary-600 hover:underline"
                      >
                        Đặt lịch tiêm
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
