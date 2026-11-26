import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Fingerprint, LoaderCircle, LockKeyhole, LogOut, Moon, Phone, ShieldCheck, Sun } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'
import './App.css'

const api = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Request could not be completed')
  return data
}

function App() {
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [stage, setStage] = useState('phone')
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState(null)
  const [dark, setDark] = useState(true)
  const [ready, setReady] = useState(false)
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    let alive = true
    api('/auth/me').then((data) => alive && setUser(data.user)).catch(() => {}).finally(() => alive && setReady(true))
    return () => { alive = false }
  }, [])

  useEffect(() => {
    const widgetId = import.meta.env.VITE_MSG91_WIDGET_ID
    const tokenAuth = import.meta.env.VITE_MSG91_TOKEN_AUTH
    if (!widgetId || !tokenAuth) return
    const init = () => window.initSendOTP?.({ widgetId, tokenAuth, exposeMethods: true, captchaRenderId: 'msg91-captcha', success: () => {}, failure: (error) => console.error('MSG91 widget error', error) })
    const existing = document.querySelector('script[data-msg91-widget]')
    if (existing) {
      if (window.initSendOTP) init()
      else existing.addEventListener('load', init, { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://verify.msg91.com/otp-provider.js'
    script.async = true
    script.dataset.msg91Widget = 'true'
    script.onload = init
    script.onerror = () => toast.error('Could not load the MSG91 verification service.')
    document.head.appendChild(script)
    return () => script.removeEventListener?.('load', init)
  }, [])

  useEffect(() => {
    if (!remaining) return undefined
    const timer = window.setTimeout(() => setRemaining((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [remaining])

  const requestOtp = async (event) => {
    event.preventDefault()
    const digits = phone.replace(/\D/g, '')
    if (!/^[6-9]\d{9}$/.test(digits)) return toast.error('Enter a valid 10-digit Indian mobile number.')
    if (!window.sendOtp) return toast.error('MSG91 widget is not ready. Check your widget settings and reload.')
    setBusy(true)
    let completed = false
    const timeout = window.setTimeout(() => {
      if (completed) return
      completed = true
      setBusy(false)
      toast.error('MSG91 is taking too long. Check your messages before trying again.')
    }, 25000)
    const finish = () => {
      if (completed) return false
      completed = true
      window.clearTimeout(timeout)
      return true
    }
    const sent = (data) => {
      if (!finish()) return
      const requestId = data?.message || data?.reqId || data?.request_id
      if (typeof requestId === 'string') window.__otpReqId = requestId
      setBusy(false)
      setStage('otp')
      setRemaining(30)
      toast.success('MSG91 accepted the OTP request. Delivery may take a moment.')
    }
    const failed = (error) => {
      if (!finish()) return
      setBusy(false)
      toast.error(error?.message || 'MSG91 could not send the OTP.')
    }
    try {
      const result = window.sendOtp(`91${digits}`, sent, failed)
      if (result && typeof result.then === 'function') result.then(sent, failed)
    } catch (error) {
      finish()
      setBusy(false)
      toast.error(error.message || 'Could not start OTP verification.')
    }
  }

  const verifyOtp = async (event) => {
    event.preventDefault()
    if (!/^\d{6}$/.test(otp)) return toast.error('Enter the 6-digit OTP.')
    if (!window.verifyOtp) return toast.error('MSG91 widget is not ready. Reload and try again.')
    setBusy(true)
    let completed = false
    const timeout = window.setTimeout(() => {
      if (completed) return
      completed = true
      setBusy(false)
      toast.error('OTP verification timed out. Please try again.')
    }, 25000)
    const finish = () => {
      if (completed) return false
      completed = true
      window.clearTimeout(timeout)
      return true
    }
    const failed = (error) => {
      if (!finish()) return
      setBusy(false)
      toast.error(error?.message || 'That OTP could not be verified.')
    }
    try {
      const verified = async (data) => {
        if (!finish()) return
        try {
          const accessToken = data?.message || data?.token || data?.accessToken
          if (!accessToken) throw new Error('MSG91 did not return a verification token.')
          const result = await api('/auth/verify-widget', { method: 'POST', body: JSON.stringify({ accessToken, widgetId: import.meta.env.VITE_MSG91_WIDGET_ID }) })
          setUser(result.user)
          toast.success('Your number is verified. Welcome!')
        } catch (error) { toast.error(error.message) }
        finally { setBusy(false) }
      }
      const result = window.verifyOtp(otp, verified, failed, window.__otpReqId)
      if (result && typeof result.then === 'function') result.then(verified, failed)
    } catch (error) {
      finish()
      setBusy(false)
      toast.error(error.message || 'Could not verify this OTP.')
    }
  }

  const resendOtp = () => {
    if (remaining || !window.retryOtp) return
    setBusy(true)
    let completed = false
    const timeout = window.setTimeout(() => {
      if (completed) return
      completed = true
      setBusy(false)
      toast.error('Resending OTP timed out. Check your messages before trying again.')
    }, 25000)
    const finish = () => {
      if (completed) return false
      completed = true
      window.clearTimeout(timeout)
      return true
    }
    const sent = () => { if (finish()) { setBusy(false); setRemaining(30); toast.success('A new OTP is on its way.') } }
    const failed = (error) => { if (finish()) { setBusy(false); toast.error(error?.message || 'Could not resend OTP.') } }
    try {
      const result = window.retryOtp(null, sent, failed, window.__otpReqId)
      if (result && typeof result.then === 'function') result.then(sent, failed)
    } catch (error) { finish(); setBusy(false); toast.error(error.message || 'Could not resend OTP.') }
  }

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch (error) { toast.error(error.message) }
    setUser(null); setStage('phone'); setOtp(''); setPhone('')
  }

  return (
    <main className={dark ? 'app-shell dark' : 'app-shell light'}>
      <Toaster position="top-center" toastOptions={{ style: { background: dark ? '#171a22' : '#fff', color: dark ? '#f5f6f8' : '#1b2330', border: '1px solid #ffffff1a' } }} />
      <header className="topbar"><a className="brand" href="#home" aria-label="Verity home"><span className="brand-mark"><Fingerprint size={20} /></span><span>verity<span className="brand-dot">.</span></span></a><div className="topbar-right"><span className="secure-label"><LockKeyhole size={13} /> Secure access</span><button className="theme-button" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun size={17} /> : <Moon size={17} />}</button></div></header>
      <section className="main-layout">
        <div className="story-panel"><div className="eyebrow"><span className="eyebrow-line" /> SIMPLE. PRIVATE. YOURS.</div><h1>Good to<br />have you <span>back.</span></h1><p className="story-copy">Sign in with a one-time code. No passwords to remember, no compromises on security.</p><div className="trust-card"><div className="trust-icon"><ShieldCheck size={19} /></div><div><strong>Your privacy comes first</strong><span>We never share your number with anyone.</span></div><Check className="trust-check" size={17} /></div><div className="decor-orb orb-one" /><div className="decor-orb orb-two" /></div>
        <div className="form-panel"><div className="form-card">
          {!ready ? <div className="loading"><LoaderCircle className="spin" size={24} /><span>Checking your session…</span></div> : user ? <div className="welcome-state"><div className="success-icon"><Check size={26} /></div><div className="step-label">SIGNED IN</div><h2>Welcome back.</h2><p className="form-subtitle">Your number <strong>+{user.phone}</strong> is verified and your session is secure.</p><div className="session-box"><span className="session-dot" /> Active secure session <span>Protected</span></div><button className="primary-button" onClick={logout}>Sign out <LogOut size={16} /></button></div> : <>
            {stage === 'otp' && <button className="back-button" onClick={() => { setStage('phone'); setOtp('') }}><ArrowLeft size={15} /> Change number</button>}
            <div className="form-symbol">{stage === 'phone' ? <Phone size={21} /> : <ShieldCheck size={21} />}</div><div className="step-label">{stage === 'phone' ? 'WELCOME BACK' : 'ONE LAST STEP'}</div><h2>{stage === 'phone' ? 'Sign in' : 'Check your phone'}</h2><p className="form-subtitle">{stage === 'phone' ? 'Enter your number and we’ll text you a secure sign-in code.' : <>We requested a 6-digit code for <strong>+91 {phone}</strong>. If it doesn’t arrive, check MSG91 delivery logs before resending.</>}</p>
            {stage === 'phone' ? <form onSubmit={requestOtp}><label className="field-label" htmlFor="phone">Mobile number</label><div className="phone-field"><span className="country-code">🇮🇳 <span>+91</span><i /></span><input id="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="00000 00000" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))} required /></div><div id="msg91-captcha" className="captcha-slot" /><button className="primary-button" disabled={busy || phone.length !== 10}>{busy ? <><LoaderCircle className="spin" size={17} /> Sending code…</> : <>Continue <ArrowRight size={17} /></>}</button></form> : <form onSubmit={verifyOtp}><label className="field-label" htmlFor="otp">Verification code</label><input className="otp-input" id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="• • • • • •" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} required /><div className="resend-row">{remaining > 0 ? <span>Resend code in <b>00:{String(remaining).padStart(2, '0')}</b></span> : <span>Didn’t receive a code?</span>}<button type="button" onClick={resendOtp} disabled={remaining > 0 || busy}>Resend</button></div><button className="primary-button" disabled={busy || otp.length !== 6}>{busy ? <><LoaderCircle className="spin" size={17} /> Verifying…</> : <>Verify &amp; sign in <ArrowRight size={17} /></>}</button></form>}
            <div className="form-footer"><LockKeyhole size={13} /><span>Your connection is encrypted and your data stays private.</span></div>
          </>}
        </div><div className="copyright">© 2026 Verity. Secure by design.</div></div>
      </section>
      <footer className="page-footer"><span>BUILT FOR PEACE OF MIND</span><div><span className="footer-dot" /> 256-bit encrypted <span className="footer-divider">·</span> Privacy-first</div></footer>
    </main>
  )
}

export default App
