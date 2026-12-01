const API_URL = '';

// Limits of ONE deposit, in T€ (play money). The server checks them too
// (CreditWalletDto in the backend): these only show the problem early.
export const MIN_DEPOSIT = 10;
export const MAX_DEPOSIT = 50000;

// The message to show under the amount field, or '' when the amount can be sent.
export function depositAmountError(value) {
  const text = String(value).trim();
  if (text === '') return 'Enter an amount';
  if (!/^\d+$/.test(text)) return 'Enter a whole number';
  const amount = Number(text);
  if (amount < MIN_DEPOSIT) return `The minimum deposit is T€ ${MIN_DEPOSIT}`;
  if (amount > MAX_DEPOSIT) return `The maximum deposit is T€ ${MAX_DEPOSIT.toLocaleString('en-US')}`;
  return '';
}

// Limits of ONE withdrawal, in T€. The server checks them too (DebitWalletDto
// in the backend), and it never takes more than the balance.
export const MIN_WITHDRAWAL = 1;
export const MAX_WITHDRAWAL = 50000;

// The same checks for a withdrawal. Whether the balance covers it is checked
// apart, in the window, because that is not a mistake in the amount typed.
export function withdrawAmountError(value) {
  const text = String(value).trim();
  if (text === '') return 'Enter an amount';
  if (!/^\d+$/.test(text)) return 'Enter a whole number';
  const amount = Number(text);
  if (amount < MIN_WITHDRAWAL) return `The minimum withdrawal is T€ ${MIN_WITHDRAWAL}`;
  if (amount > MAX_WITHDRAWAL) return `The maximum withdrawal is T€ ${MAX_WITHDRAWAL.toLocaleString('en-US')}`;
  return '';
}

// POST /wallet/credit -> adds play money to the logged-in user's own account.
// Answers { id, username, wallet } with the new balance in `wallet`.
// A refused request throws an Error with the server's message and the HTTP status.
export async function depositFunds(token, amount) {
  const response = await fetch(`${API_URL}/wallet/credit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ amount }),
  });

  if (!response.ok) {
    let message = 'Could not add the funds';
    try {
      const body = await response.json();
      message = Array.isArray(body.message) ? body.message.join(', ') : body.message || message;
    } catch {
      // the answer was not JSON: keep the default message
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

// POST /wallet/debit -> takes play money out of the logged-in user's own account.
// The server only debits when the balance covers the amount, in one atomic
// update, so the balance never goes below zero. Answers { id, username, wallet }
// with the new balance in `wallet`.
// A refused request throws an Error with the server's message and the HTTP status.
export async function withdrawFunds(token, amount) {
  const response = await fetch(`${API_URL}/wallet/debit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ amount }),
  });

  if (!response.ok) {
    let message = 'Could not withdraw the funds';
    try {
      const body = await response.json();
      message = Array.isArray(body.message) ? body.message.join(', ') : body.message || message;
    } catch {
      // the answer was not JSON: keep the default message
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return response.json();
}