import { useState } from 'react';
import {
  MIN_DEPOSIT, MAX_DEPOSIT, depositAmountError,
  MIN_WITHDRAWAL, MAX_WITHDRAWAL, withdrawAmountError,
} from '../api/wallet';
import { modal } from './modalStyles';

const QUICK_AMOUNTS = [10, 100, 500, 1000, 5000, 10000];
const fmt = (n) => n.toLocaleString('en-US');

// "Add funds" window, which also withdraws: the money is fake, so any amount
// between MIN_DEPOSIT and MAX_DEPOSIT can be added, and up to the balance (at
// most MAX_WITHDRAWAL) can be withdrawn. The server checks the amount again.
//
//   balance     the current balance, to preview the new one
//   onDeposit   async (amount) => ...  sends the deposit; throws if it is refused
//   onWithdraw  async (amount) => ...  sends the withdrawal; throws if it is refused
export default function DepositModal({ balance, onDeposit, onWithdraw, onClose }) {
  const [amount, setAmount] = useState('100');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(''); // '', 'deposit' or 'withdraw'

  const value = Number(amount);
  const depositError = depositAmountError(amount);
  const withdrawError = withdrawAmountError(amount);
  const coversWithdrawal = value <= balance;
  // A problem with the amount itself (empty, not a whole number) is shown once.
  const sameProblem = Boolean(depositError) && depositError === withdrawError;

  async function send(action, request) {
    setError('');
    setLoading(action);
    try {
      await request(value);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading('');
    }
  }

  // Enter in the amount field adds the funds, as before.
  function handleSubmit(e) {
    e.preventDefault();
    if (!depositError) send('deposit', onDeposit);
  }

  return (
    <div className={modal.overlay} onClick={onClose}>
      <div className={modal.box} onClick={(e) => e.stopPropagation()}>
        <h2 className={modal.title}>Add or withdraw funds</h2>
        <p className={`${modal.text} text-[13px] opacity-75`}>
          Play money only. Add T€ {MIN_DEPOSIT} to T€ {fmt(MAX_DEPOSIT)} at a time, or withdraw up to
          your balance (at most T€ {fmt(MAX_WITHDRAWAL)}).
        </p>
        <form className={modal.form} onSubmit={handleSubmit}>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((quick) => (
              <button
                key={quick}
                type="button"
                className="cursor-pointer rounded-[3px] border border-edge bg-transparent px-2.5 py-[5px] font-term text-[10px] font-bold tracking-[0.08em] text-muted transition-all duration-150 hover:border-accent hover:text-accent"
                onClick={() => {
                  setAmount(String(quick));
                  setError('');
                }}
              >
                {quick.toLocaleString('en-US')}
              </button>
            ))}
          </div>

          {/* min and max: the smallest and largest amount one of the buttons accepts */}
          <input
            className={modal.field}
            name="amount"
            type="number"
            inputMode="numeric"
            min={MIN_WITHDRAWAL}
            max={MAX_DEPOSIT}
            step="1"
            placeholder="Amount"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError('');
            }}
            required
          />


          {/* Show the balance changes, or explain why an action is unavailable. */}
          {sameProblem ? (
            <div className={modal.error}>{depositError}</div>
          ) : (
            <>
              <div className={depositError ? modal.error : `${modal.text} text-[13px] opacity-85`}>
                {depositError || `After adding: ${fmt(balance + value)} T€`}
              </div>
              <div className={withdrawError ? modal.error : `${modal.text} text-[13px] opacity-85`}>
                {withdrawError || (coversWithdrawal
                  ? `After withdrawing: ${fmt(balance - value)} T€`
                  : `You can withdraw at most T€ ${fmt(balance)}`)}
              </div>
            </>
          )}

          {error && <div className={modal.error}>{error}</div>}

          <div className="flex flex-wrap gap-2">
            <button
              className={modal.submit}
              type="submit"
              disabled={loading !== '' || Boolean(depositError)}
            >
              {loading === 'deposit' ? 'Adding...' : 'Add funds'}
            </button>
            <button
              type="button"
              className="cursor-pointer rounded-[3px] border border-edge bg-transparent px-3 py-2 font-term text-[11px] font-bold tracking-[0.08em] text-muted transition-all duration-150 hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
              disabled={loading !== '' || Boolean(withdrawError) || !coversWithdrawal}
              onClick={() => send('withdraw', onWithdraw)}
            >
              {loading === 'withdraw' ? 'Withdrawing...' : 'Withdraw funds'}
            </button>
          </div>
        </form>
        <button className={modal.close} onClick={onClose}>&times;</button>
      </div>
    </div>
  );
}