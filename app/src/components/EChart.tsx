// Pembungkus ECharts ringan dengan tema aplikasi dan ResizeObserver
import { useEffect, useRef } from 'react'
import * as echarts from 'echarts'

const AXIS = { color: '#5C6A6B', fontFamily: 'Plus Jakarta Sans', fontSize: 11 }

// Gaya dasar: sumbu tipis, grid halus, tooltip putih bergaris
export function baseOption(extra: Record<string, unknown>) {
  return {
    animationDuration: 500,
    animationEasing: 'cubicOut',
    textStyle: { fontFamily: 'Plus Jakarta Sans', color: '#22302F' },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#FFFDF9',
      borderColor: '#E8DFD2',
      textStyle: { color: '#22302F', fontSize: 12 },
      extraCssText: 'box-shadow: 0 6px 20px rgba(34,48,47,0.08); border-radius: 8px;',
    },
    legend: { top: 0, left: 0, itemWidth: 14, itemHeight: 8, textStyle: { color: '#5C6A6B', fontSize: 12 } },
    grid: { left: 56, right: 20, top: 40, bottom: 44, containLabel: false },
    ...extra,
  }
}

export function axis(name: string, extra: Record<string, unknown> = {}) {
  return {
    type: 'value',
    name,
    nameLocation: 'middle',
    nameGap: 30,
    nameTextStyle: { ...AXIS, fontSize: 12 },
    axisLabel: AXIS,
    axisLine: { lineStyle: { color: '#D9CDBB' } },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: '#EFE8DD' } },
    scale: true,
    ...extra,
  }
}

export function EChart({ option, height = 320, onClick }: { option: unknown; height?: number; onClick?: (p: any) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (!ref.current) return
    const c = echarts.init(ref.current)
    chart.current = c
    const ro = new ResizeObserver(() => c.resize())
    ro.observe(ref.current)
    return () => {
      ro.disconnect()
      c.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    chart.current?.setOption(option as echarts.EChartsOption, true)
  }, [option])

  useEffect(() => {
    const c = chart.current
    if (!c || !onClick) return
    c.on('click', onClick)
    return () => {
      c.off('click', onClick)
    }
  }, [onClick])

  return <div ref={ref} style={{ height }} className="w-full" />
}
