import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Info, LogOut, UserRound } from 'lucide-react'
import { logout } from '@/lib/api/auth'
import { getMe, type UserMeResponse } from '@/lib/api/users'
import { useAuth } from '@/lib/auth/useAuth'
import { decodeJwt } from '@/lib/auth/jwt'
import { formatDateVN } from '@/lib/utils/dateUtils'
import ErrorBanner from '@/components/ui/ErrorBanner'
import LoadingState from '@/components/ui/LoadingState'

const ROLE_LABEL: Record<string, string> = {
  MEDICAL_STAFF: 'Nhân viên y tế',
  FACILITY_ADMIN: 'Quản trị viên cơ sở',
}

const ROLE_SCOPE: Record<string, string> = {
  MEDICAL_STAFF: 'Xem danh sách hẹn hôm nay, ghi nhận tiêm và đính chính bản ghi tiêm chủng tại cơ sở công tác.',
  FACILITY_ADMIN: 'Quản lý danh mục vắc xin, tồn kho, nhập lô và công suất tiếp nhận của các cơ sở đang hoạt động.',
}

function formatDateTime(seconds?: number): string {
  if (!seconds) return 'Không rõ'
  return new Date(seconds * 1000).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function Rows({ rows }: { rows: [string, string | undefined | null][] }) {
  return (
    <dl className="mt-3 divide-y divide-gray-200">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-6 py-3">
          <dt className="shrink-0 text-sm text-gray-700">{label}</dt>
          <dd className={`text-right text-base ${value ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
            {value || 'Chưa có'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Account page for staff/admin. Identity and work-place come from GET /users/me (C17); the sign-in session times
 * are read from the token. A FACILITY_ADMIN is not bound to one facility in the BE data model (C19).
 */
export default function MyAccount() {
  const navigate = useNavigate()
  const { token, role, clearAuth } = useAuth()
  const claims = decodeJwt(token)
  const [me, setMe] = useState<UserMeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    document.title = 'Tài khoản – Sổ Tiêm Chủng'
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    getMe()
      .then(setMe)
      .catch(() => setError('Không tải được thông tin tài khoản. Kiểm tra kết nối mạng rồi thử lại.'))
      .finally(() => setLoading(false))
  }, [reloadKey])

  async function handleLogout() {
    try { await logout() } catch { /* ignore */ }
    clearAuth()
    navigate('/internal/login')
  }

  const isStaff = role === 'MEDICAL_STAFF'

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Tài khoản</h1>
      <p className="mt-1 text-base text-gray-500">Thông tin nhân viên và phiên đăng nhập hiện tại.</p>
      <p className="mt-4 flex items-start gap-2 rounded-lg bg-gray-100 px-3 py-2.5 text-base text-gray-700">
        <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
        Thông tin này chỉ để xem. Nhân viên không tự sửa được; cần thay đổi thì liên hệ quản trị hệ thống của cơ sở.
      </p>

      {loading && (
        <div className="mt-6">
          <LoadingState label="Đang tải thông tin tài khoản…" rows={3} />
        </div>
      )}

      {error && (
        <div className="mt-6">
          <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        </div>
      )}

      {me && (
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section aria-labelledby="acc-person" className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 id="acc-person" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
              <UserRound size={20} strokeWidth={1.75} className="text-gray-700" aria-hidden="true" />
              Thông tin nhân viên
            </h2>
            <Rows
              rows={[
                ['Họ và tên', me.fullName],
                ...(isStaff ? ([['Mã nhân viên', me.staffCode], ['Chuyên môn', me.specialization]] as [string, string | undefined][]) : []),
                ['Vai trò', ROLE_LABEL[me.role] ?? me.role],
                ['Số điện thoại', me.phone],
                ['Email', me.email],
                ['Trạng thái tài khoản', me.active ? 'Đang hoạt động' : 'Đã khóa'],
                ['Tài khoản tạo ngày', me.createdAt ? formatDateVN(me.createdAt) : undefined],
              ]}
            />
          </section>

          <div className="space-y-6">
            <section aria-labelledby="acc-work" className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 id="acc-work" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                <Building2 size={20} strokeWidth={1.75} className="text-gray-700" aria-hidden="true" />
                Nơi công tác
              </h2>
              {isStaff && me.facilityName ? (
                <Rows
                  rows={[
                    ['Cơ sở', me.facilityName],
                    ['Địa chỉ', me.facilityAddress],
                    ['Tỉnh/thành phố', me.facilityProvince],
                    ['Điện thoại cơ sở', me.facilityPhone],
                  ]}
                />
              ) : (
                <p className="mt-3 flex items-start gap-2 rounded-lg bg-gray-100 px-3 py-2.5 text-base text-gray-700">
                  <Info size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
                  {isStaff
                    ? 'Tài khoản chưa được gán cơ sở công tác.'
                    : 'Quản trị viên không gắn với một cơ sở cụ thể, mà quản lý tất cả cơ sở đang hoạt động.'}
                </p>
              )}
            </section>

            <section aria-labelledby="acc-session" className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 id="acc-session" className="text-lg font-semibold text-gray-900">Quyền và phiên đăng nhập</h2>
              <p className="mt-2 text-base text-gray-700">{ROLE_SCOPE[role ?? ''] ?? ''}</p>
              <Rows
                rows={[
                  ['Đăng nhập lúc', formatDateTime(claims?.iat)],
                  ['Phiên hết hạn lúc', formatDateTime(claims?.exp)],
                ]}
              />
              <div className="mt-4 border-t border-gray-200 pt-4">
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-400 bg-white px-4 text-base font-semibold text-gray-700 hover:bg-gray-100"
                >
                  <LogOut size={18} strokeWidth={1.75} aria-hidden="true" />
                  Đăng xuất
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
