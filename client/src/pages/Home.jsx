import { ArrowRight, BadgeCheck, BarChart3, Check, Leaf, MapPin, ShieldCheck, Sprout, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'

const crops = [
  { name: 'Geedi Mamidi', telugu: 'గీడి మామిడి', image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=700&q=85' },
  { name: 'Vari', telugu: 'వరి', image: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=700&q=85' },
  { name: 'Minumulu', telugu: 'మినుములు', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=85' },
  { name: 'Verusenagalu', telugu: 'వేరుశెనగలు', image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=700&q=85' }
]

export default function Home() {
  const { t } = useLanguage()
  return (
    <main>
      <section className="hero-section">
        <div className="hero-overlay" />
        <div className="container hero-content">
          <div className="hero-copy">
            <div className="eyebrow"><Leaf size={16} /> Agriculture marketplace for ASR District</div>
            <h1>{t('heroTitle')}</h1>
            <p className="telugu-headline">{t('heroTelugu')}</p>
            <p className="hero-lead">{t('heroLead')}</p>
            <div className="hero-actions">
              <Link className="button button-primary button-large" to="/register">{t('registerFarmer')} <ArrowRight size={18} /></Link>
              <Link className="button button-glass button-large" to="/market">{t('exploreMarket')}</Link>
            </div>
            <div className="hero-trust">
              <span><ShieldCheck size={18} /> Verified users</span>
              <span><BadgeCheck size={18} /> Transparent prices</span>
              <span><Users size={18} /> Direct connections</span>
            </div>
          </div>
          <aside className="hero-feature" aria-label="Marketplace highlights">
            <div className="hero-feature-image">
              <span className="hero-image-label"><span /> Rooted in ASR District</span>
              <img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=85" alt="Golden light over green agricultural fields" />
            </div>
            <div className="hero-feature-card">
              <span className="feature-icon"><Sprout size={19} /></span>
              <div>
                <p>Grown with purpose</p>
                <strong>A fairer market starts at the source.</strong>
              </div>
              <span className="feature-check"><Check size={15} /></span>
            </div>
            <div className="hero-location"><MapPin size={14} /> Alluri Sitharama Raju, Andhra Pradesh</div>
          </aside>
        </div>
        <div className="hero-bottom-note"><span>01</span><span>Technology rooted in the land</span><span className="hero-note-line" /></div>
      </section>

      <section className="section section-light" id="about">
        <div className="container two-column">
          <div>
            <span className="section-kicker">A better kind of marketplace</span>
            <h2>A fairer agricultural economy starts with a more direct connection.</h2>
            <p>RYTHU DIRECT connects farmers with government and private buyers through a secure, transparent marketplace. Farmers retain control of their listings while buyers discover verified produce and clear location details.</p>
            <div className="feature-list">
              <span><ShieldCheck /> Secure role-based accounts</span>
              <span><BarChart3 /> Clear market-rate comparison</span>
              <span><Sprout /> Built for regional agriculture</span>
            </div>
          </div>
          <div className="mission-card">
            <span className="mission-icon"><Sprout size={23} /></span>
            <span className="mission-eyebrow">Our north star</span>
            <h3>More value in the hands that grow it.</h3>
            <p>Give every farmer a clearer path to the people who value their harvest.</p>
            <div className="mission-stat"><strong>ASR</strong><span>Built around our region</span><ArrowRight size={18} /></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading process-heading">
            <div><span className="section-kicker">Straightforward by design</span><h2>From harvest to connection.</h2></div>
            <Link className="text-link" to="/how-it-works">See how it works <ArrowRight size={16} /></Link>
          </div>
          <div className="step-grid">
            {[
              ['01', 'Create your account', 'Register as a farmer or buyer with mobile verification-ready profile details.'],
              ['02', 'List or discover crops', 'Farmers publish quantity, quality and expected price. Buyers filter and compare.'],
              ['03', 'Connect securely', 'Send structured enquiries and manage responses inside the platform.']
            ].map(([number, title, text]) => (
              <article className="step-card" key={number}>
                <span>{number}</span><h3>{title}</h3><p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-dark">
        <div className="container">
          <div className="section-heading process-heading">
            <div><span className="section-kicker">From the fields around us</span><h2>Local produce. Regional opportunity.</h2></div>
            <Link className="text-link text-link-light" to="/market">Explore the marketplace <ArrowRight size={16} /></Link>
          </div>
          <div className="crop-grid">
            {crops.map((crop) => (
              <article className="crop-card" key={crop.name}>
                <img src={crop.image} alt={crop.name} />
                <div>
                  <h3>{crop.name}</h3>
                  <p>{crop.telugu}</p>
                  <Link to="/market">View marketplace <ArrowRight size={15} /></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading centered">
            <span className="section-kicker">The difference is in the details</span>
            <h2>A marketplace designed around trust.</h2>
          </div>
          <div className="stats-grid">
            <div><strong>4+</strong><span>Core crop categories</span></div>
            <div><strong>3</strong><span>Protected user roles</span></div>
            <div><strong>24/7</strong><span>Digital marketplace access</span></div>
            <div><strong>100%</strong><span>Ownership-controlled listings</span></div>
          </div>
        </div>
      </section>

      <section className="section section-emerald">
        <div className="container support-card">
          <div>
            <span className="section-kicker">Know what your harvest is worth</span>
            <h2>Make your next market decision with more clarity.</h2>
            <p>Government and private rates are clearly identified. Until a verified source is entered by an administrator, demo rates remain visibly marked as demo.</p>
          </div>
          <Link className="button button-light" to="/rates">View market rates <ArrowRight size={18} /></Link>
        </div>
      </section>
    </main>
  )
}
