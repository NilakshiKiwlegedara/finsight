import { RiseOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
export default function Brand() { return <Link className="brand" to="/"><span className="brand-mark"><RiseOutlined /></span>FinSight<span className="brand-dot">.</span></Link> }
