import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import RateOrderPopup from '../../../src/pages/account/RateOrderPopup'

vi.mock('../../../src/components/ui/Popup', () => ({
  default: ({ open, footer, children }) => open ? <div>{children}{footer}</div> : null,
}))

it('submits a rated item and displays the API error if review submission fails', async () => {
  const onSubmit = vi.fn().mockRejectedValue(new Error('This order has already been reviewed'))
  render(<RateOrderPopup open order={{ id: 'order-1', items: [{ id: 'item-1', productName: 'Meal Bowl', quantity: 1 }] }}
    onSubmit={onSubmit} />)

  fireEvent.click(screen.getByRole('radio', { name: '5 stars' }))
  fireEvent.click(screen.getByRole('button', { name: 'Submit Rating' }))

  await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
    orderId: 'order-1', dishes: [expect.objectContaining({ dishId: 'item-1', stars: 5 })],
  })))
  expect(await screen.findByRole('alert')).toHaveTextContent('This order has already been reviewed')
  expect(screen.getByRole('button', { name: 'Submit Rating' })).toBeEnabled()
})
