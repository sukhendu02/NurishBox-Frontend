import { expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import OrderProgress from '../../../src/components/orderTracking/OrderProgress'

it('shows every normal order stage in sequence and marks the live stage', () => {
  render(<OrderProgress status="PREPARED" />)
  const steps = within(screen.getByRole('region', { name: 'Order progress' })).getAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual([
    'Pending', 'Placed', 'Confirmed', 'Preparing', 'Prepared', 'Out for delivery', 'Delivered',
  ])
  expect(within(steps[4]).getByText('Prepared').closest('li')).toHaveAttribute('aria-current', 'step')
  expect(steps[5]).not.toHaveAttribute('aria-current')
})

it('branches from pending to failed without showing later fulfillment steps', () => {
  render(<OrderProgress status="FAILED" />)
  expect(screen.getAllByRole('listitem').map((step) => step.textContent)).toEqual(['Pending', 'Failed'])
  expect(screen.getByText('Failed').closest('li')).toHaveAttribute('aria-current', 'step')
})

it('shows cancellation after the last reached stage', () => {
  render(<OrderProgress status="CANCELLED" order={{ payment: { method: 'COD' }, confirmedAt: '2026-12-02', preparingAt: '2026-12-02' }} />)
  expect(screen.getAllByRole('listitem').map((step) => step.textContent)).toEqual([
    'Pending', 'Placed', 'Confirmed', 'Preparing', 'Cancelled',
  ])
})
