// Tailwind classes shared by the modal windows (login, register, add funds,
 // report, new post). They live here so each window does not repeat them.
export const modal = {
  // Dark overlay covering the entire screen and centring the modal window.
  overlay: 'fixed inset-0 z-[1000] flex items-center justify-center bg-black/60',

  // Main modal container. Uses a fixed width on larger screens and adapts
  // to smaller screens, leaving 32px of space on the sides.
  box: 'relative flex w-80 flex-col gap-3 rounded-lg bg-modal p-6 max-[600px]:w-[calc(100vw-32px)] max-[600px]:max-w-80',

  // Text colour used for modal titles.
  title: 'text-ink',

  // Text colour used for regular text inside the modal.
  text: 'text-ink',

  // Form layout: arranges fields vertically with spacing between them.
  form: 'flex flex-col gap-3',

  // Input field style: full width, rounded border, dark background and white text.
  field: 'w-full rounded border border-[#333] bg-field p-2 text-white',

  // Submit button style: pointer cursor, accent background and bold text.
  submit: 'cursor-pointer rounded border-0 bg-accent p-2.5 font-semibold',

  // Error message style: small text using the theme's error colour.
  error: 'text-[13px] text-error',

  // Close button positioned in the top-right corner of the modal.
  close: 'absolute right-3 top-2 cursor-pointer border-0 bg-transparent text-[20px] text-white',
};
