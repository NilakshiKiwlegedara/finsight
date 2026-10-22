import { Outlet } from 'react-router-dom'
import LeafBrand from '../components/auth/LeafBrand'
import GrowthIllustration from '../components/auth/GrowthIllustration'
export default function LoginVisualLayout() {
  return <div className="login-reference-layout"><div className="login-reference-frame"><aside className="login-reference-story"><div className="login-story-brand"><LeafBrand /><p>Spend Smarter.<br />Live Better.</p></div><GrowthIllustration /><blockquote>&ldquo;A better<br />financial future<br />starts with you.&rdquo;</blockquote></aside><main className="login-reference-form"><div className="login-mobile-brand"><LeafBrand /><p>Spend Smarter. Live Better.</p></div><Outlet /></main></div></div>
}
