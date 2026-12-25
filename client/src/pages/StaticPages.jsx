import { CheckCircle2, Mail, MapPin, Phone, ShieldCheck, Sprout, Users } from 'lucide-react'

export function AboutPage() {
  return (
    <main className="inner-page">
      <section className="page-hero">
        <div className="container"><span className="section-kicker">About us</span><h1>Building a transparent agriculture marketplace.</h1><p>RYTHU DIRECT is designed around the needs of farmers in Alluri Sitharama Raju District.</p></div>
      </section>
      <section className="section">
        <div className="container two-column">
          <div><h2>Direct, secure and region-aware.</h2><p>Our platform replaces uncertainty with structured crop listings, role-based access and clear buyer enquiries.</p></div>
          <div className="value-grid">
            <article><Sprout /><h3>Farmer-first</h3><p>Farmers control listing details and ownership.</p></article>
            <article><ShieldCheck /><h3>Secure</h3><p>JWT authentication and protected role workflows.</p></article>
            <article><Users /><h3>Connected</h3><p>Government and private buyers in one marketplace.</p></article>
          </div>
        </div>
      </section>
    </main>
  )
}

export function HowItWorksPage() {
  const steps = [
    ['Register', 'Create a farmer or buyer account with validated details.'],
    ['Publish or discover', 'Farmers publish crops and buyers search with useful filters.'],
    ['Enquire', 'Buyers send structured enquiries to farmers.'],
    ['Manage', 'Farmer and buyer track the enquiry status securely.']
  ]
  return (
    <main className="inner-page">
      <section className="page-hero"><div className="container"><span className="section-kicker">How it works</span><h1>A simple path from listing to connection.</h1></div></section>
      <section className="section"><div className="container timeline">{steps.map(([title, text], index) => <article key={title}><span>{index + 1}</span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></section>
    </main>
  )
}

export function ContactPage() {
  return (
    <main className="inner-page">
      <section className="page-hero"><div className="container"><span className="section-kicker">Contact</span><h1>We are here to support the agriculture community.</h1></div></section>
      <section className="section"><div className="container contact-grid">
        <article><MapPin /><h3>District</h3><p>Alluri Sitharama Raju District, Andhra Pradesh</p></article>
        <article><Phone /><h3>Phone</h3><p>+91 90000 00000</p></article>
        <article><Mail /><h3>Email</h3><p>support@rythudirect.in</p></article>
      </div><div className="contact-note"><CheckCircle2 /> This is the platform contact information. Production phone and email should be replaced with approved official details.</div></section>
    </main>
  )
}
