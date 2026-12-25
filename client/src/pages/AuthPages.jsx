import { useState } from 'react'
import { ArrowRight, LoaderCircle, ShieldCheck, Sprout } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { dashboardPathForRole } from '../authNavigation'
import { AuthField, AuthNotice, PasswordField } from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'

const mobilePattern = /^[6-9]\d{9}$/

function AuthLayout({ children, className = '' }) {
  return (
    <main className="auth-page">
      <div className={`container auth-layout ${className}`.trim()}>
        <aside className="auth-aside">
          <span className="auth-kicker"><Sprout size={16} /> Rooted in a better way forward</span>
          <h2>Good things grow when people connect directly.</h2>
          <p>One trusted place for farmers to bring their harvest to market, and for buyers to find produce close to its source.</p>
          <div className="auth-trust"><ShieldCheck size={18} /><span>Private by design. Built for a fairer market.</span></div>
          <span className="auth-aside-location">ALLURI SITHARAMA RAJU · ANDHRA PRADESH</span>
        </aside>
        {children}
      </div>
    </main>
  )
}

export function LoginPage() {
  const { login, authError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const nextErrors = {}
    if (!mobilePattern.test(mobile.trim())) nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number'
    if (!password) nextErrors.password = 'Enter your password'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const user = await login(mobile.trim(), password)
      const from = location.state?.from
      const returnPath = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')
        ? from
        : dashboardPathForRole(user.role)
      navigate(returnPath, { replace: true, state: { notice: 'You are signed in.' } })
    } catch (requestError) {
      setError(requestError.message)
      setErrors(requestError.errors || {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout className="auth-layout-login">
      <section className="auth-card" aria-labelledby="login-title">
        <span className="section-kicker">Welcome back</span>
        <h1 id="login-title">Sign in to your account</h1>
        <p className="auth-card-intro">Access your RYTHU DIRECT workspace and keep your market moving.</p>
        <AuthNotice>{authError || error}</AuthNotice>
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <AuthField
            id="login-mobile"
            name="mobile"
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile number"
            value={mobile}
            onChange={(event) => setMobile(event.target.value)}
            error={errors.mobile}
          />
          <PasswordField
            id="login-password"
            name="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
          />
          <button className="button button-primary button-large auth-submit" type="submit" disabled={submitting}>
            {submitting ? <><LoaderCircle className="auth-spinner" size={18} /> Signing in</> : <>Sign in securely <ArrowRight size={17} /></>}
          </button>
        </form>
        <p className="auth-admin-note">Admin accounts are provisioned securely by platform administrators.</p>
        <p className="form-footnote">New to the marketplace? <Link to="/register">Create an account</Link></p>
      </section>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const { registerFarmer, registerBuyer } = useAuth()
  const navigate = useNavigate()
  const [accountType, setAccountType] = useState('farmer')
  const [form, setForm] = useState({
    fullName: '',
    organizationName: '',
    contactPerson: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    district: 'Alluri Sitharama Raju',
    mandal: '',
    village: '',
    buyerType: 'private',
    address: ''
  })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setError('')
  }

  function validateForm() {
    const nextErrors = {}
    if (!mobilePattern.test(form.mobile.trim())) nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number'
    if (!form.email.trim() && accountType === 'buyer') nextErrors.email = 'Email is required for buyer accounts'
    else if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address'
    }
    if (form.password.length < 8) nextErrors.password = 'Use at least 8 characters'
    else if (new TextEncoder().encode(form.password).length > 72) nextErrors.password = 'Password must be no more than 72 bytes'
    if (form.confirmPassword !== form.password) nextErrors.confirmPassword = 'Passwords do not match'

    if (accountType === 'farmer') {
      if (!form.fullName.trim()) nextErrors.fullName = 'Enter your full name'
      if (!form.district.trim()) nextErrors.district = 'Enter your district'
      if (!form.mandal.trim()) nextErrors.mandal = 'Enter your mandal'
      if (!form.village.trim()) nextErrors.village = 'Enter your village'
    } else {
      if (!form.organizationName.trim()) nextErrors.organizationName = 'Enter your organization name'
      if (!form.contactPerson.trim()) nextErrors.contactPerson = 'Enter a contact person'
      if (!form.address.trim()) nextErrors.address = 'Enter your organization address'
    }
    return nextErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const nextErrors = validateForm()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const user = accountType === 'farmer'
        ? await registerFarmer({
            fullName: form.fullName.trim(),
            mobile: form.mobile.trim(),
            email: form.email.trim(),
            password: form.password,
            district: form.district.trim(),
            mandal: form.mandal.trim(),
            village: form.village.trim()
          })
        : await registerBuyer({
            organizationName: form.organizationName.trim(),
            contactPerson: form.contactPerson.trim(),
            mobile: form.mobile.trim(),
            email: form.email.trim(),
            password: form.password,
            buyerType: form.buyerType,
            address: form.address.trim()
          })
      navigate(dashboardPathForRole(user.role), {
        replace: true,
        state: { notice: 'Your account has been created successfully.' }
      })
    } catch (requestError) {
      setError(requestError.message)
      setErrors(requestError.errors || {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout className="auth-layout-register">
      <section className="auth-card auth-card-register" aria-labelledby="register-title">
        <span className="section-kicker">Join the marketplace</span>
        <h1 id="register-title">Create your account</h1>
        <p className="auth-card-intro">Choose how you take part in a more direct agricultural market.</p>
        <div className="account-type-switch" role="group" aria-label="Choose account type">
          <button type="button" className={accountType === 'farmer' ? 'selected' : ''} onClick={() => { setAccountType('farmer'); setError(''); setErrors({}) }}>Farmer</button>
          <button type="button" className={accountType === 'buyer' ? 'selected' : ''} onClick={() => { setAccountType('buyer'); setError(''); setErrors({}) }}>Buyer</button>
        </div>
        <AuthNotice>{error}</AuthNotice>
        <form className="auth-form auth-form-grid" onSubmit={handleSubmit} noValidate>
          {accountType === 'farmer' ? (
            <>
              <AuthField id="farmer-name" name="fullName" label="Full name" autoComplete="name" placeholder="Your full name" value={form.fullName} onChange={updateField} error={errors.fullName} />
              <AuthField id="farmer-district" name="district" label="District" autoComplete="address-level2" placeholder="District" value={form.district} onChange={updateField} error={errors.district} />
              <AuthField id="farmer-mandal" name="mandal" label="Mandal" placeholder="Your mandal" value={form.mandal} onChange={updateField} error={errors.mandal} />
              <AuthField id="farmer-village" name="village" label="Village" autoComplete="address-level3" placeholder="Your village" value={form.village} onChange={updateField} error={errors.village} />
            </>
          ) : (
            <>
              <AuthField id="buyer-organization" name="organizationName" label="Organization name" autoComplete="organization" placeholder="Your organization" value={form.organizationName} onChange={updateField} error={errors.organizationName} />
              <AuthField id="buyer-contact" name="contactPerson" label="Contact person" autoComplete="name" placeholder="Full name" value={form.contactPerson} onChange={updateField} error={errors.contactPerson} />
              <label className="auth-field" htmlFor="buyer-type">
                <span>Buyer type</span>
                <select id="buyer-type" name="buyerType" value={form.buyerType} onChange={updateField}>
                  <option value="private">Private</option>
                  <option value="government">Government</option>
                </select>
              </label>
              <AuthField id="buyer-mobile" name="mobile" label="Mobile number" type="tel" autoComplete="tel" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={form.mobile} onChange={updateField} error={errors.mobile} />
              <AuthField id="buyer-address" name="address" label="Organization address" className="auth-field-full" autoComplete="street-address" placeholder="Street, district, state" value={form.address} onChange={updateField} error={errors.address} />
            </>
          )}
          {accountType === 'farmer' && (
            <AuthField id="farmer-mobile" name="mobile" label="Mobile number" type="tel" autoComplete="tel" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={form.mobile} onChange={updateField} error={errors.mobile} />
          )}
          <AuthField
            id={`${accountType}-email`}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={updateField}
            error={errors.email}
            optional={accountType === 'farmer'}
          />
          <PasswordField
            id={`${accountType}-password`}
            name="password"
            label="Password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            placeholder="At least 8 characters"
            value={form.password}
            onChange={updateField}
            error={errors.password}
          />
          <PasswordField
            id={`${accountType}-confirm-password`}
            name="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={updateField}
            error={errors.confirmPassword}
          />
          <button className="button button-primary button-large auth-submit auth-field-full" type="submit" disabled={submitting}>
            {submitting
              ? <><LoaderCircle className="auth-spinner" size={18} /> Creating account</>
              : <>Create {accountType} account <ArrowRight size={17} /></>}
          </button>
        </form>
        <p className="form-footnote">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </AuthLayout>
  )
}
