import { HashRouter, Route, Routes } from 'react-router-dom'
import { SettingsProvider } from './components/SettingsProvider'
import { ToastProvider } from './components/ui'
import Home from './pages/Home'
import Sell from './pages/Sell'
import { UtangDetail, UtangList } from './pages/Utang'
import { ProductEdit, ProductList } from './pages/Products'
import Report from './pages/Report'
import Settings from './pages/Settings'

// HashRouter: works on GitHub Pages / any static host without server rewrites.
export default function App() {
  return (
    <SettingsProvider>
      <ToastProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sell" element={<Sell />} />
            <Route path="/utang" element={<UtangList />} />
            <Route path="/utang/:id" element={<UtangDetail />} />
            <Route path="/products" element={<ProductList />} />
            <Route path="/products/:id" element={<ProductEdit />} />
            <Route path="/report" element={<Report />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </HashRouter>
      </ToastProvider>
    </SettingsProvider>
  )
}
