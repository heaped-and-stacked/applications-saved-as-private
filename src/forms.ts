// Shared form behavior.

/**
 * Stops Enter in a one-line field from saving the form, so a pop-up with more
 * fields further down is saved only with the Save button. Enter still works
 * in text areas and on buttons.
 */
export function noEnterSubmit(event: KeyboardEvent): void {
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type !== 'submit') event.preventDefault();
}
