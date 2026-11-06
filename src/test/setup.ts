// Pin the timezone so date tests behave the same on CI (UTC) and on developer machines (VN, UTC+7).
process.env.TZ = 'Asia/Ho_Chi_Minh'

import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
