const ERROR_MESSAGES: Record<number, string> = {
  1001: 'Số điện thoại này đã được đăng ký.',
  1009: 'Ngày sinh không hợp lệ.',
  1010: 'Vui lòng chọn giới tính.',
  1011: 'Số CCCD gồm đúng 12 chữ số.',
  1012: 'Số CCCD này đã được đăng ký.',
  1013: 'Vui lòng chọn tỉnh/thành phố.',
  1002: 'Tài khoản không tồn tại.',
  1003: 'Số điện thoại hoặc mật khẩu không đúng.',
  1004: 'Mật khẩu phải có ít nhất 8 ký tự.',
  1005: 'Số điện thoại phải có 10–15 chữ số.',
  1006: 'Bạn không có quyền thực hiện thao tác này.',
  1007: 'Email này đã được đăng ký.',
  1008: 'Vui lòng đăng nhập để tiếp tục.',
  2001: 'Vaccine không tồn tại.',
  2002: 'Tên vaccine đã tồn tại.',
  2003: 'Vaccine này hiện không còn cung cấp.',
  2004: 'Vaccine này đã ngừng hoạt động.',
  2005: 'Số thứ tự mũi này đã tồn tại trong phác đồ.',
  2006: 'Bệnh không tồn tại.',
  2007: 'Bệnh này đã được gán cho vaccine.',
  2008: 'Tuổi tối thiểu không được lớn hơn tuổi tối đa.',
  2009: 'Nhà sản xuất không tồn tại.',
  3000: 'Đơn vị hành chính không tồn tại.',
  3001: 'Cơ sở tiêm chủng không tồn tại.',
  3002: 'Cơ sở này hiện tạm ngừng hoạt động.',
  3003: 'Cơ sở chưa cấu hình lịch tiêm cho ngày bạn chọn.',
  3004: 'Phường/xã không thuộc tỉnh/thành đã chọn.',
  3005: 'Cơ sở này đã ngừng hoạt động.',
  4001: 'Lịch hẹn không tồn tại.',
  4002: 'Slot đã đầy cho ngày này. Vui lòng chọn ngày khác hoặc cơ sở khác.',
  4003: 'Bạn đã có lịch hẹn đang chờ cho vaccine này.',
  4004: 'Chưa đủ khoảng cách ngày giữa các mũi. Vui lòng xem ngày sớm nhất có thể đặt.',
  4005: 'Lịch hẹn không ở trạng thái phù hợp để thực hiện thao tác này.',
  4006: 'Tài khoản không có quyền đặt lịch.',
  4007: 'Bạn đã hoàn thành toàn bộ phác đồ tiêm cho vaccine này.',
  5001: 'Bản ghi tiêm không tồn tại.',
  5002: 'Lô vaccine không tồn tại.',
  5003: 'Lô vaccine này không ở trạng thái hoạt động.',
  5004: 'Lô vaccine này đã hết.',
  5005: 'Thông tin không khớp với lịch hẹn.',
  5006: 'Bản ghi này đã được xác minh.',
  5007: 'Bản ghi này đã bị vô hiệu hóa.',
  5008: 'Lô vaccine này đã được thu hồi.',
  5009: 'Số lô đã tồn tại tại cơ sở này.',
  6001: 'Hồ sơ công dân không tồn tại.',
  9999: 'Lỗi hệ thống. Vui lòng thử lại sau.',
}

export function getErrorMessage(code: number, fallback?: string): string {
  return ERROR_MESSAGES[code] ?? fallback ?? 'Đã xảy ra lỗi. Vui lòng thử lại.'
}

/** BE error code from an axios error, or undefined (no response / body without a numeric code). */
export function getApiErrorCode(err: unknown): number | undefined {
  const code = (err as { response?: { data?: { code?: unknown } } })?.response?.data?.code
  return typeof code === 'number' ? code : undefined
}

/**
 * User-facing message for any thrown error. Handles both BE shapes:
 * GlobalExceptionHandler / Spring Security `{code,message}`, plus network failures (no response).
 * Note: BE returns 500/9999 for DTO validation errors (C11) — validate on the client so users rarely see it.
 */
export function apiErrorMessage(err: unknown): string {
  const status = (err as { response?: { status?: number } })?.response?.status
  if (status === undefined) {
    return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.'
  }
  return getErrorMessage(getApiErrorCode(err) ?? 9999)
}

/**
 * True when a failed request most likely means "BE has no such endpoint" (C4/C12).
 * BE answers unknown paths with 500/9999 instead of 404, so we cannot rely on status alone.
 * Only use for optional catalog loads (diseases/manufacturers/suppliers); never for user-triggered writes.
 */
export function isEndpointMissing(err: unknown): boolean {
  const status = (err as { response?: { status?: number } })?.response?.status
  return status === 404 || status === 405 || status === 500
}
