import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../App'

describe('Chippota landing page', () => {
  it('renders the hero, GitHub CTA, and demo-day footer', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: /shared costs, settled in the open/i }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /explore live preview/i }).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /view on github/i })).toHaveAttribute(
      'href',
      'https://github.com/Goodnessmbakara/chippota',
    )
    expect(screen.getByText(/built for solana campus program uniuyo demo day/i)).toBeInTheDocument()
  })

  it('lets visitors switch preview use cases and privacy views', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByText(/uniuyo lodge b — weekly generator fuel pool/i)).toBeInTheDocument()
    expect(screen.getByText(/nnpc retail, ikot ekpene road/i)).toBeInTheDocument()
    expect(screen.getAllByText('PAID').length).toBeGreaterThan(0)
    expect(screen.getAllByText('PENDING').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('tab', { name: /csc 301 paid tutorial/i }))

    expect(screen.getByText(/csc 301 paid tutorial class/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/registration number/i)).toBeInTheDocument()
    expect(screen.getByText(/21\/••\/••\/014/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /creator view/i }))
    expect(screen.getByText(/21\/EG\/CO\/014/)).toBeInTheDocument()
    expect(screen.getByText(/ndifreke.udo@uniuyo.edu.ng/)).toBeInTheDocument()
  })
})
