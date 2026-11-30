// Saldo artist: ringkasan saldo, rekening tersimpan, pengajuan penarikan, dan riwayatnya.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyVerification } from '../api/kyc.js'
import { getBalance, getPayoutAccount, listWithdrawals, requestWithdrawal, savePayoutAccount } from '../api/wallet.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction, useAsync } from '../hooks/useAsync.js'
import { BANKS, maskAccount, namesMatch } from '../lib/banks.js'
import { MIN_WITHDRAWAL, WITHDRAWAL_STATUS } from '../lib/constants.js'
import { formatDate, formatRupiah } from '../lib/format.js'
import { Alert, Button, Card, Field, Input, Loading, PageHeader, Select, StatusBadge } from '../components/ui.jsx'

function Stat({ label, value, hint, accent }) {
  return (
    <Card className={accent ? 'balance-active' : ''}>
      <p className="mono text-muted">{label}</p>
      <p className="amount mt-2 text-2xl sm:text-3xl">{formatRupiah(value)}</p>
      <p className="mt-1 text-[13px] text-muted">{hint}</p>
    </Card>
  )
}

function MfaNotice({ action }) {
  return (
    <Alert tone="amber">
      {action} wajib verifikasi dua langkah.{' '}
      <Link to="/pengaturan#keamanan" className="underline underline-offset-4">
        Aktifkan autentikator di Pengaturan
      </Link>
      .
    </Alert>
  )
}

function AccountForm({ account, kycName, onSaved, onCancel }) {
  const [form, setForm] = useState({
    bankCode: account?.bank_code ?? '',
    accountNumber: account?.account_number ?? '',
    accountName: account?.account_name ?? kycName ?? '',
  })
  const [act, busy, error] = useAction()
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const wallet = BANKS.find((b) => b.code === form.bankCode)?.wallet
  const mismatch = kycName && form.accountName.trim().length >= 3 && !namesMatch(form.accountName, kycName)

  const submit = (e) => {
    e.preventDefault()
    act('save', async () => {
      await savePayoutAccount(form)
      await onSaved()
    })
  }

  return (
    <form onSubmit={submit} autoComplete="off" className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      <Field label="Bank / e-wallet" htmlFor="p-bank">
        <Select id="p-bank" name="p-bank" required value={form.bankCode} onChange={set('bankCode')}>
          <option value="" disabled>
            Pilih bank atau e-wallet…
          </option>
          <optgroup label="Bank">
            {BANKS.filter((b) => !b.wallet).map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="E-wallet">
            {BANKS.filter((b) => b.wallet).map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </optgroup>
        </Select>
      </Field>
      <Field label={wallet ? 'Nomor HP e-wallet' : 'Nomor rekening'} hint="Hanya angka." htmlFor="p-number">
        <Input
          id="p-number"
          name="p-number"
          inputMode="numeric"
          spellCheck={false}
          pattern="[0-9 \-]{5,24}"
          required
          value={form.accountNumber}
          onChange={set('accountNumber')}
        />
      </Field>
      <Field
        label="Nama pemilik rekening"
        hint={kycName ? 'Terisi otomatis dari nama di KTP yang sudah diverifikasi.' : undefined}
        htmlFor="p-name"
      >
        <Input id="p-name" name="p-name" required value={form.accountName} onChange={set('accountName')} />
      </Field>
      {mismatch && (
        <Alert tone="amber">
          Nama ini berbeda dengan nama di KTP ({kycName}). Dana hanya boleh ditarik ke rekening atas namamu sendiri.
        </Alert>
      )}
      {!kycName && (
        <p className="text-sm text-muted">
          Setelah verifikasi identitas di{' '}
          <Link to="/studio" className="underline underline-offset-4">
            Studio
          </Link>
          , nama rekening dicocokkan otomatis dengan nama di KTP.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={busy === 'save'}>
          Simpan rekening
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Batal
          </Button>
        )}
      </div>
    </form>
  )
}

function AccountCard({ account, kycName, verified, onSaved }) {
  const [editing, setEditing] = useState(false)

  return (
    <Card className="grid gap-3">
      <h2 className="font-display text-lg font-bold">Rekening penarikan</h2>
      {!verified ? (
        <MfaNotice action="Menyimpan atau mengganti rekening" />
      ) : !account || editing ? (
        <AccountForm
          account={account}
          kycName={kycName}
          onCancel={account ? () => setEditing(false) : null}
          onSaved={async () => {
            setEditing(false)
            await onSaved()
          }}
        />
      ) : (
        <>
          <div>
            <p className="font-semibold">
              {account.bank_name} {maskAccount(account.account_number)}
            </p>
            <p className="text-sm text-body">a.n. {account.account_name}</p>
          </div>
          {account.name_matches_kyc ? (
            <Alert tone="green">Nama cocok dengan nama di KTP.</Alert>
          ) : (
            <Alert tone="amber">
              {kycName
                ? 'Nama rekening belum cocok dengan nama di KTP. Admin akan menahan penarikan sampai diperbaiki.'
                : 'Nama rekening akan dicocokkan setelah kamu menyelesaikan verifikasi identitas.'}
            </Alert>
          )}
          <Button variant="outline" className="self-start" onClick={() => setEditing(true)}>
            Ganti rekening
          </Button>
        </>
      )}
    </Card>
  )
}

function WithdrawForm({ available, account, verified, onDone }) {
  const [amount, setAmount] = useState('')
  const [ok, setOk] = useState('')
  const [act, busy, error] = useAction()
  const disabled = !verified || !account || available < MIN_WITHDRAWAL

  const submit = (e) => {
    e.preventDefault()
    if (busy) return
    setOk('')
    act('withdraw', async () => {
      await requestWithdrawal({ amount })
      setOk('Permintaan penarikan dikirim. Admin akan mentransfer ke rekeningmu.')
      setAmount('')
      await onDone()
    })
  }

  return (
    <Card>
      <h2 className="mb-1 font-display text-lg font-bold">Tarik saldo</h2>
      <p className="mb-4 text-sm text-muted">
        Bisa ditarik: {formatRupiah(available)} · minimal {formatRupiah(MIN_WITHDRAWAL)}
      </p>
      <form onSubmit={submit} autoComplete="off" className="flex flex-col gap-3">
        {!verified && <MfaNotice action="Penarikan dana" />}
        {verified && !account && <Alert tone="amber">Simpan rekening penarikan dulu.</Alert>}
        {error && <Alert>{error}</Alert>}
        {ok && <Alert tone="green">{ok}</Alert>}
        <Field label="Jumlah (Rp)" htmlFor="w-amount">
          <Input
            id="w-amount"
            name="w-amount"
            prefix="Rp"
            type="number"
            min={MIN_WITHDRAWAL}
            max={available || undefined}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        {account && (
          <p className="text-sm text-body">
            Dikirim ke {account.bank_name} {maskAccount(account.account_number)} a.n. {account.account_name}
          </p>
        )}
        <Button type="submit" loading={busy === 'withdraw'} disabled={disabled} className="self-start">
          Ajukan penarikan
        </Button>
      </form>
    </Card>
  )
}

export default function Wallet() {
  const { user, mfa } = useAuth()
  const verified = mfa.current === 'aal2'
  const { data, error, reload } = useAsync(async () => {
    const [balance, withdrawals, account, verification] = await Promise.all([
      getBalance(user.id),
      listWithdrawals(user.id),
      getPayoutAccount(user.id),
      getMyVerification(user.id),
    ])
    return { balance, withdrawals, account, verification }
  }, [user.id])

  if (error) return <Alert>{error.message}</Alert>
  if (!data) return <Loading />
  const { balance, withdrawals, account, verification } = data
  const kycName = verification?.status === 'approved' ? verification.verified_name : null

  return (
    <>
      <PageHeader title="Saldo" section="Artist" subtitle="Pantau saldo, atur rekening, dan tarik penghasilanmu." />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Saldo ditahan" value={balance.pending} hint="Order dibayar, menunggu persetujuan klien" />
        <Stat label="Bisa ditarik" value={balance.available} hint="Sudah disetujui klien" accent />
        <Stat label="Sudah ditransfer" value={balance.paid_out} hint="Total penarikan yang dibayar" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid content-start gap-6">
          <AccountCard account={account} kycName={kycName} verified={verified} onSaved={reload} />
          <WithdrawForm available={balance.available} account={account} verified={verified} onDone={reload} />
        </div>
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold">Riwayat penarikan</h2>
          {withdrawals.length === 0 ? (
            <p className="text-body">Belum ada penarikan.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {withdrawals.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="amount">{formatRupiah(w.amount)}</p>
                    <p className="text-muted">
                      {w.bank_name} {maskAccount(w.account_number)} · {formatDate(w.created_at)}
                    </p>
                    {w.admin_note && <p className="text-muted">{w.admin_note}</p>}
                  </div>
                  <StatusBadge map={WITHDRAWAL_STATUS} value={w.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
