import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'
import InternalLoginPage from '../internal/InternalLoginPage'

const login = vi.fn()
const register = vi.fn()
vi.mock('@/lib/api/auth', () => ({
  login: (...a: unknown[]) => login(...a),
  register: (...a: unknown[]) => register(...a),
  getProvinces: () => Promise.resolve([{ code: '01', name: 'Hà Nội' }]),
}))
vi.mock('@/lib/api/citizens', () => ({ getMyProfile: () => Promise.resolve({ userId: 1 }) }))

const WRONG = 'Số điện thoại hoặc mật khẩu không đúng.'

async function signIn(label: string) {
  await userEvent.type(screen.getByLabelText(label), '0901000001')
  await userEvent.type(screen.getByLabelText('Mật khẩu'), 'password')
  await userEvent.click(screen.getByRole('button', { name: /Tiếp tục|^Đăng nhập$/ }))
}

beforeEach(() => { login.mockReset(); register.mockReset() })

describe('sign-in on the wrong portal does not reveal the account type', () => {
  it('citizen page: staff credentials get the same message as a wrong password', async () => {
    login.mockResolvedValue({ token: 't', role: 'FACILITY_ADMIN' })
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    await signIn('Số điện thoại')
    expect(await screen.findByText(WRONG)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(new RegExp(`^${WRONG}$`))
  })

  it('internal page: citizen credentials get the same message as a wrong password', async () => {
    login.mockResolvedValue({ token: 't', role: 'CITIZEN' })
    render(<MemoryRouter><InternalLoginPage /></MemoryRouter>)
    await signIn('Số điện thoại công tác')
    expect(await screen.findByText(WRONG)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(new RegExp(`^${WRONG}$`))
  })
})

describe('register consent', () => {
  it('cannot submit until the box is ticked, and the box starts unticked', async () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>)
    const box = screen.getByRole('checkbox', { name: /Tôi đồng ý với điều khoản/ })
    expect(box).not.toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
    expect(await screen.findByText('Bạn cần đồng ý với điều khoản để tạo tài khoản.')).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
    await userEvent.click(box)
    expect(screen.queryByText('Bạn cần đồng ý với điều khoản để tạo tài khoản.')).not.toBeInTheDocument()
  })
})
