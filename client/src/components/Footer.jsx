import { Leaf, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link className="brand brand-light" to="/">
            <span className="brand-mark"><Leaf size={22} /></span>
            <span><strong>RYTHU</strong> DIRECT</span>
          </Link>
          <p>Transparent agriculture markets for farmers, buyers and government partners.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link to="/market">Crop Market</Link>
          <Link to="/rates">Government Rates</Link>
          <Link to="/how-it-works">How It Works</Link>
        </div>
        <div>
          <h3>Contact</h3>
          <p><MapPin size={16} /> Alluri Sitharama Raju District, AP</p>
          <p><Phone size={16} /> +91 90000 00000</p>
          <p><Mail size={16} /> support@rythudirect.in</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2026 RYTHU DIRECT</span>
        <span>Built for farmers. Designed for trust.</span>
      </div>
    </footer>
  )
}
