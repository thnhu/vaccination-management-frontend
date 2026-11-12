import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import RichText from './RichText'

describe('RichText', () => {
  it('groups "- " lines into lists and keeps other lines as paragraphs', () => {
    const { container } = render(
      <RichText text={'Trẻ từ 2 tháng:\n- 2 mũi cơ bản\n- 1 mũi nhắc\n\nNgười lớn:\n- 2 mũi'} />,
    )
    expect(container.querySelectorAll('ul')).toHaveLength(2)
    expect(container.querySelectorAll('li')).toHaveLength(3)
    expect(screen.getByText('Trẻ từ 2 tháng:').tagName).toBe('P')
  })

  it('renders markup as text, not HTML', () => {
    const { container } = render(<RichText text={'<b>x</b>'} />)
    expect(container.querySelector('b')).toBeNull()
    expect(screen.getByText('<b>x</b>')).toBeInTheDocument()
  })
})
