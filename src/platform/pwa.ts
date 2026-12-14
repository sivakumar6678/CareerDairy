import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function usePwa() {
  const [ready, setReady] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt>()
  const { needRefresh: [updateAvailable] } = useRegisterSW({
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
  async function updateServiceWorker() {
    const workers = navigator.serviceWorker
    const waiting = (await workers.getRegistration())?.waiting
    if (!waiting) throw new Error('No update is waiting.')
    const previous = workers.controller
    await new Promise<void>((resolve, reject) => {
      const changed = () => {
        if (!workers.controller || workers.controller === previous) return
        cleanup()
        resolve()
      }
      const timer = window.setTimeout(() => {
        cleanup()
        reject(new Error('The updated worker did not take control.'))
      }, 10_000)
      function cleanup() {
        window.clearTimeout(timer)
        workers.removeEventListener('controllerchange', changed)
      }
      workers.addEventListener('controllerchange', changed)
      waiting.postMessage({ type: 'SKIP_WAITING' })
    })
    window.location.reload()
  }
  return { ready, updateAvailable, updateServiceWorker, canInstall: Boolean(installPrompt), install }
}
