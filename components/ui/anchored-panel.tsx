"use client"

import { createContext, useCallback, useContext, useRef, type ReactNode, type RefObject } from 'react'
import { placeFloatingPanel } from './floating-placement'

// 自定义锚定浮层：每个触发器持有自己的锚，跨 Portal 保留原键盘、焦点和选值语义。
const Anchor = createContext<RefObject<HTMLButtonElement | null> | null>(null)

export function AnchoredPanel({ children }: { children: ReactNode }) {
    const anchor = useRef<HTMLButtonElement>(null)
    return <Anchor.Provider value={anchor}>{children}</Anchor.Provider>
}

export function useAnchor() {
    return useContext(Anchor)
}

export function usePanelPlacement() {
    const anchor = useAnchor()
    return useCallback((panel: HTMLDivElement | null) => {
        const trigger = anchor?.current
        const layer = panel?.parentElement
        if (!trigger || !panel || !layer?.hasAttribute('data-radix-popper-content-wrapper')) return

        const viewport = window.visualViewport
        const scrollArea = panel.querySelector<HTMLElement>('[data-radix-select-viewport]')
        const update = () => {
            const rect = trigger.getBoundingClientRect()
            const left = viewport?.offsetLeft ?? 0
            const top = viewport?.offsetTop ?? 0
            const width = viewport?.width ?? document.documentElement.clientWidth
            const bounds = { left, top, right: left + width, bottom: top + (viewport?.height ?? window.innerHeight) }
            const hidden = !rect.width || !rect.height || rect.bottom <= top || rect.right <= left ||
                rect.left >= bounds.right || rect.top >= bounds.bottom
            if (hidden) {
                trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
                return
            }
            panel.style.setProperty('--panel-width', Math.max(0, width - 16) + 'px')
            const overflow = scrollArea ? scrollArea.scrollHeight - scrollArea.clientHeight : 0
            const height = panel.scrollHeight + panel.offsetHeight - panel.clientHeight + overflow
            const pos = placeFloatingPanel(rect, bounds, panel.offsetWidth, height)
            panel.style.setProperty('--panel-height', pos.maxHeight + 'px')
            panel.dataset.placement = pos.side
            layer.style.setProperty('--panel-x', pos.left + 'px')
            layer.style.setProperty('--panel-y', pos.top + 'px')
            layer.dataset.anchored = ''
        }
        const observer = new ResizeObserver(update)
        observer.observe(trigger)
        observer.observe(panel)
        if (scrollArea) observer.observe(scrollArea)
        const events = new AbortController()
        for (const target of [window, viewport]) {
            for (const event of ['scroll', 'resize']) {
                target?.addEventListener(event, update, { capture: true, passive: true, signal: events.signal })
            }
        }
        update()
        return () => {
            events.abort()
            observer.disconnect()
            delete layer.dataset.anchored
        }
    }, [anchor])
}
