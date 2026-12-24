import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Feedback from '../../../src/pages/account/Feedback.jsx'

function fillFeedback() {
  fireEvent.click(screen.getByRole('button', { name: 'Great', exact: true }))
  fireEvent.click(screen.getByRole('button', { name: 'Food taste & quality' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Your message' }), { target: { value: 'Fresh and tasty meals' } })
}

it('shows the feedback form without the removed community panels', () => {
  render(<Feedback />)
  expect(screen.getByRole('heading', { name: 'Overall experience' })).toBeInTheDocument()
  expect(screen.queryByText('Why your voice matters')).not.toBeInTheDocument()
  expect(screen.queryByText('Recent community fixes')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Submit feedback' })).toBeDisabled()
})

it('submits selected feedback and shows success only after the handler responds', async () => {
  const submit = vi.fn().mockResolvedValue({ ok: true })
  render(<Feedback onSubmit={submit} />)
  fillFeedback()
  fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }))
  await waitFor(() => expect(submit).toHaveBeenCalledWith(expect.objectContaining({
    mood: 4, overallStars: 4, areas: ['TASTE'], orderId: null, message: 'Fresh and tasty meals',
  })))
  expect(await screen.findByText('Thank you for your feedback')).toBeInTheDocument()
  expect(screen.queryByText(/Vitality Points/)).not.toBeInTheDocument()
})

it('keeps the form and reports an error when submission is unavailable', async () => {
  render(<Feedback />)
  fillFeedback()
  fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Feedback submission is currently unavailable')
  expect(screen.getByRole('textbox', { name: 'Your message' })).toHaveValue('Fresh and tasty meals')
  expect(screen.queryByText('Thank you for your feedback')).not.toBeInTheDocument()
})
