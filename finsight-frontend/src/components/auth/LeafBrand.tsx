import { Link } from 'react-router-dom'
export default function LeafBrand() {
  return <Link className="leaf-brand" to="/login" aria-label="FinSight home"><svg viewBox="0 0 40 44" aria-hidden="true"><defs><linearGradient id="brand-leaf" x2="0.8" y2="1"><stop stopColor="#b7df42" /><stop offset="1" stopColor="#38a94a" /></linearGradient></defs><path d="M35 3C12 3 3 14 5 29c17 7 30-7 30-26Z" fill="url(#brand-leaf)" /><path d="M4 38 28 11" stroke="#248b48" strokeWidth="2" strokeLinecap="round" /></svg><span>FinSight</span></Link>
}
