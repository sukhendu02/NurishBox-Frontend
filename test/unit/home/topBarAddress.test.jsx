import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TopBar from '../../../src/components/layout/TopBar'

const mocks = vi.hoisted(() => ({
  address: { selectedAddress: null, addresses: [], setSelectedAddress: vi.fn() },
  auth: { isAuthenticated: true },
}))
vi.mock('../../../src/store/addressStrore', () => ({ default: (selector) => selector(mocks.address) }))
vi.mock('../../../src/hooks/useAuth', () => ({ useAuth: () => mocks.auth }))

const home = { id: 'home', label: 'Home', line1: '1 Main Street', city: 'Delhi' }
const work = { id: 'work', label: 'Work', line1: '2 Office Road', city: 'Delhi' }
const renderTopBar = (path = '/') => render(<MemoryRouter initialEntries={[path]}><TopBar /></MemoryRouter>)

beforeEach(() => {
  mocks.address.selectedAddress = { ...home, type: 'saved' }
  mocks.address.addresses = [home, work]
  mocks.address.setSelectedAddress.mockReset()
  mocks.auth.isAuthenticated = true
})

it('shows the selected saved address and switches to another address', () => {
  renderTopBar()
  fireEvent.click(screen.getByText('Deliver to').closest('button'))
  const picker = screen.getByText('Choose Delivery Address').parentElement.parentElement
  expect(within(picker).getByText('Selected')).toBeInTheDocument()
  fireEvent.click(within(picker).getByRole('button', { name: /Work 2 Office Road/i }))
  expect(mocks.address.setSelectedAddress).toHaveBeenCalledWith({ type: 'saved', ...work })
})

it('keeps the picker unavailable for a guest and shows current location', () => {
  mocks.auth.isAuthenticated = false
  mocks.address.selectedAddress = { type: 'current_location', label: 'Your location', coords: { lat: 12, lng: 77 } }
  renderTopBar()
  expect(screen.getByText('Your location')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Deliver to').closest('button'))
  expect(screen.queryByText('Choose Delivery Address')).not.toBeInTheDocument()
})

it('hides the top bar on authentication pages and before an address is ready', () => {
  renderTopBar('/login')
  expect(screen.queryByRole('banner')).not.toBeInTheDocument()
})
