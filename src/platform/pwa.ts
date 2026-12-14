import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function usePwa() {
  const [ready, setReady] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt>()
  const { needRefresh: [updateAvailable], updateServiceWorker } = useRegisterSW({
    onOfflineReady() {
      setReady(Boolean(navigator.serviceWorker?.controller))
    },
  })
  useEffect(() => {
    const worker = navigator.serviceWorker
    const update = () => setReady(Boolean(worker?.controller))
    const prompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPrompt)
    }
    update()
    worker?.addEventListener('controllerchange', update)
    window.addEventListener('beforeinstallprompt', prompt)
    const installed = () => setInstallPrompt(undefined)
    window.addEventListener('appinstalled', installed)
    return () => {
      worker?.removeEventListener('controllerchange', update)
      window.removeEventListener('beforeinstallprompt', prompt)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  async function install() {
    if (!installPrompt) return
    setInstallPrompt(undefined)
    await installPrompt.prompt()
  }
  return { ready, updateAvailable, updateServiceWorker, canInstall: Boolean(installPrompt), install }
}
