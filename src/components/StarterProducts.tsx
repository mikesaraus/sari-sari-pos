import { useTranslation } from 'react-i18next'
import { addStarterProducts, removeStarterProducts } from '../lib/actions'
import { useToast } from '../lib/toast'
import { Button } from './ui'

/** One tap adds the common-products starter list (stock 0), with Undo. */
export function StarterProducts() {
  const { t } = useTranslation()
  const toast = useToast()
  const add = async () => {
    const ids = await addStarterProducts()
    if (!ids.length) return toast(t('products.starterNone'))
    toast(t('products.starterAdded', { count: ids.length }), () => removeStarterProducts(ids))
  }
  return (
    <div>
      <p className="mb-3 text-slate-700">{t('products.starterHint')}</p>
      <Button className="w-full" onClick={add}>🛒 {t('products.starterAdd')}</Button>
    </div>
  )
}
