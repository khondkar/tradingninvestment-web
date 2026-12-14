import { createRoot } from 'react-dom/client'
import '../../components/research/SP500ReturnMethodsResearch.css'
import { embedView } from './rollingEmbed'
import RollingReturns from './RollingReturns'

createRoot(document.getElementById('chart')!).render(<RollingReturns embed={embedView(window.location.search)} />)
