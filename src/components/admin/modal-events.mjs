// File inputs dispatch a bubbling cancel event when their picker is dismissed.
// Only a cancel event originating at the dialog may dismiss the modal itself.
export function handleModalCancel(event, onClose, busy = false) {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  if (!busy) onClose();
}
