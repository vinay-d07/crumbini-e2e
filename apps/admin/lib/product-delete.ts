import type { ConfirmOptions } from '@/components/Confirm'

/** Asked before a product is deleted for good, from the list or its edit page. */
export const deleteConfirm = (name: string): ConfirmOptions => ({
  title: `Delete ${name} for good?`,
  body: 'It is removed from the menu and from this list, and cannot be brought back. Past orders keep their details. To take it off the menu for now, archive it instead.',
  confirm: 'Delete it',
  danger: true,
})
