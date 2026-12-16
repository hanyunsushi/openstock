// 下拉选择菜单 / 悬浮下拉菜单：默认下方居中；用可视视口和实测尺寸自动避让，不写死业务位置。
export type FloatingRect = Pick<DOMRectReadOnly, 'left' | 'top' | 'right' | 'bottom'>
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

export function placeFloatingPanel(anchor: FloatingRect, viewport: FloatingRect, width: number, height: number, gutter = 8) {
  const minX = viewport.left + gutter
  const maxX = Math.max(minX, viewport.right - gutter - width)
  const center = (anchor.left + anchor.right - width) / 2
  let align: 'center' | 'start' | 'end' = 'center'
  let left = center
  if (center < minX) {
    left = anchor.left
    align = 'start'
  } else if (center > maxX) {
    left = anchor.right - width
    align = 'end'
  }
  left = clamp(left, minX, maxX)

  const below = Math.max(0, viewport.bottom - gutter - (anchor.bottom + gutter))
  const above = Math.max(0, anchor.top - gutter - (viewport.top + gutter))
  const side = height > below && above > below ? 'top' : 'bottom'
  const maxHeight = side === 'top' ? above : below
  const top = side === 'top' ? anchor.top - gutter - Math.min(height, maxHeight) : anchor.bottom + gutter
  return { left, top, side, align, maxHeight, gap: gutter }
}
