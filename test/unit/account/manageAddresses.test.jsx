import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ManageAddress from '../../../src/pages/account/ManageAddresses'

const mocks = vi.hoisted(() => ({
  state: { addresses: [], isLoadingAddresses: false, isSaving: false },
  addAddress: vi.fn(), updateAddress: vi.fn(), deleteAddress: vi.fn(), setDefaultAddress: vi.fn(),
}))
vi.mock('../../../src/store/userStore', () => ({ default: () => ({
  ...mocks.state, addAddress: mocks.addAddress, updateAddress: mocks.updateAddress,
  deleteAddress: mocks.deleteAddress, setDefaultAddress: mocks.setDefaultAddress,
}) }))
vi.mock('react-router-dom', async (importOriginal) => ({
  ...await importOriginal(), useOutletContext: () => ({ isLoadingProfile: false }),
}))
vi.mock('../../../src/pages/account/MapPickerModal', () => ({ default: ({ open, onConfirm, onClose }) => open ? <div>
  <button onClick={() => onConfirm({ latitude: 12.5, longitude: 77.5, line1: '1 Main Street', city: 'Delhi', state: 'Delhi', pincode: '110001' })}>Confirm map location</button>
  <button onClick={onClose}>Close map</button>
</div> : null }))

const home = {
  id: 'home', label: 'HOME', isDefault: true, receiversName: 'Asha', receiversPhone: '9999999999',
  line1: '1 Main Street', city: 'Delhi', state: 'Delhi', pincode: '110001', country: 'India',
}
const work = { ...home, id: 'work', label: 'WORK', isDefault: false, line1: '2 Work Street' }
const openAddForm = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Add First Address' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm map location' }))
}

beforeEach(() => {
  mocks.state.addresses = []
  mocks.state.isLoadingAddresses = false
  mocks.state.isSaving = false
  for (const key of ['addAddress', 'updateAddress', 'deleteAddress', 'setDefaultAddress']) mocks[key].mockReset()
  mocks.addAddress.mockResolvedValue({ ok: true })
  mocks.updateAddress.mockResolvedValue({ ok: true })
  mocks.deleteAddress.mockResolvedValue(true)
  mocks.setDefaultAddress.mockResolvedValue(true)
})

describe('saved address page', () => {
  it('shows the empty state and moves through map selection to the form', () => {
    render(<ManageAddress />)
    expect(screen.getByText('No Saved Addresses')).toBeInTheDocument()
    openAddForm()
    expect(screen.getByPlaceholderText('Flat / Building / Street')).toHaveValue('1 Main Street')
    expect(screen.getByPlaceholderText('City')).toHaveValue('Delhi')
  })

  it('validates required receiver details before sending an address', () => {
    render(<ManageAddress />)
    openAddForm()
    fireEvent.submit(screen.getByRole('button', { name: 'Save Address' }).closest('form'))
    expect(screen.getByText("Receiver's name is required")).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Asha' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Save Address' }).closest('form'))
    expect(screen.getByText('Phone is required')).toBeInTheDocument()
    expect(mocks.addAddress).not.toHaveBeenCalled()
  })

  it('validates phone and pincode formats before saving', () => {
    render(<ManageAddress />)
    openAddForm()
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByPlaceholderText('9876543210'), { target: { value: '123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Address' }))
    expect(screen.getByText('Enter a valid 10-digit number')).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText('9876543210'), { target: { value: '9999999999' } })
    fireEvent.change(screen.getByPlaceholderText('000000'), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Address' }))
    expect(screen.getByText('Enter a valid 6-digit pincode')).toBeInTheDocument()
    expect(mocks.addAddress).not.toHaveBeenCalled()
  })

  it('saves a trimmed address with map coordinates', async () => {
    render(<ManageAddress />)
    openAddForm()
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: ' Asha ' } })
    fireEvent.change(screen.getByPlaceholderText('9876543210'), { target: { value: '9999999999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Address' }))
    await waitFor(() => expect(mocks.addAddress).toHaveBeenCalledWith(expect.objectContaining({
      receiversName: 'Asha', receiversPhone: '9999999999', latitude: 12.5, longitude: 77.5,
    })))
    expect(screen.queryByRole('button', { name: 'Save Address' })).not.toBeInTheDocument()
  })

  it('keeps the form open and shows a server validation error', async () => {
    mocks.addAddress.mockResolvedValue({ ok: false, error: 'Address limit reached' })
    render(<ManageAddress />)
    openAddForm()
    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByPlaceholderText('9876543210'), { target: { value: '9999999999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Address' }))
    expect(await screen.findByText('Address limit reached')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save Address' })).toBeInTheDocument()
  })

  it('sets a nondefault address as default', async () => {
    mocks.state.addresses = [home, work]
    render(<ManageAddress />)
    fireEvent.click(screen.getByRole('button', { name: 'Set as Default' }))
    await waitFor(() => expect(mocks.setDefaultAddress).toHaveBeenCalledWith('work'))
  })

  it('cancels deletion without calling the API', () => {
    mocks.state.addresses = [home]
    render(<ManageAddress />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete address' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(mocks.deleteAddress).not.toHaveBeenCalled()
    expect(screen.queryByText('Remove Address?')).not.toBeInTheDocument()
  })

  it('keeps the deletion dialog open after a failure', async () => {
    mocks.state.addresses = [home]
    mocks.deleteAddress.mockResolvedValue(false)
    render(<ManageAddress />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete address' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(mocks.deleteAddress).toHaveBeenCalledWith('home'))
    expect(screen.getByText('Remove Address?')).toBeInTheDocument()
  })
})
