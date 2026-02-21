'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  HiOutlineBeaker,
  HiOutlineChevronDown,
  HiOutlineChevronUp,
  HiOutlineTrash,
  HiOutlineClock,
  HiOutlineExclamationTriangle,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineArrowPath,
  HiOutlineChevronRight,
  HiOutlineBolt,
  HiOutlineCalculator,
  HiOutlineCube,
  HiOutlineShieldCheck,
  HiOutlineDocumentText,
} from 'react-icons/hi2'
import {
  TbRulerMeasure,
  TbBoxModel2,
  TbColumns3,
} from 'react-icons/tb'
import { LuLoader2 } from 'react-icons/lu'

// --- Constants ---
const AGENT_ID = '69995dee0ab3a50ca24853eb'

const SECTION_TYPES = ['C-channel', 'Z-section', 'Hat', 'I-beam', 'Custom'] as const
type SectionType = typeof SECTION_TYPES[number]

// --- Interfaces ---
interface SummaryData {
  max_allowable_load_kn: number
  governing_failure_mode: string
  overall_safety_factor: number
  safety_status: string
}

interface SectionPropertiesData {
  area_mm2: number
  moment_of_inertia_x_mm4: number
  moment_of_inertia_y_mm4: number
  section_modulus_x_mm3: number
  section_modulus_y_mm3: number
  centroid_x_mm: number
  centroid_y_mm: number
  effective_width_web_mm: number
  effective_width_flange_mm: number
  radius_of_gyration_x_mm: number
  radius_of_gyration_y_mm: number
}

interface StressAnalysisData {
  axial_stress_mpa: number
  bending_stress_mpa: number
  shear_stress_mpa: number
  von_mises_stress_mpa: number
  axial_stress_ratio: number
  bending_stress_ratio: number
  shear_stress_ratio: number
  axial_utilization_pct: number
  bending_utilization_pct: number
  shear_utilization_pct: number
}

interface BucklingAnalysisData {
  euler_buckling_load_kn: number
  local_buckling_stress_mpa: number
  distortional_buckling_load_kn: number
  governing_buckling_mode: string
  slenderness_ratio_x: number
  slenderness_ratio_y: number
}

interface CombinedLoadingData {
  interaction_ratio: number
  interaction_equation: string
  governing_combination: string
  axial_capacity_kn: number
  moment_capacity_knm: number
  shear_capacity_kn: number
}

interface SafetyFactorsData {
  sf_axial: number
  sf_bending: number
  sf_shear: number
  sf_buckling: number
  sf_combined: number
  sf_governing: number
  governing_check: string
  code_reference: string
}

interface AnalysisResult {
  summary: SummaryData
  section_properties: SectionPropertiesData
  stress_analysis: StressAnalysisData
  buckling_analysis: BucklingAnalysisData
  combined_loading: CombinedLoadingData
  safety_factors: SafetyFactorsData
}

interface GeometryForm {
  web_height: string
  flange_width: string
  lip_length: string
  thickness: string
  corner_radius: string
}

interface MaterialForm {
  yield_strength: string
  elastic_modulus: string
  poissons_ratio: string
}

interface LoadingForm {
  axial_force: string
  bending_moment: string
  shear_force: string
}

interface LoadToggles {
  axial: boolean
  bending: boolean
  shear: boolean
}

interface HistoryEntry {
  id: number
  sectionType: SectionType
  geometry: GeometryForm
  material: MaterialForm
  loading: LoadingForm
  result: AnalysisResult
  timestamp: string
}

// --- Sample data ---
const SAMPLE_RESULT: AnalysisResult = {
  summary: {
    max_allowable_load_kn: 42.8,
    governing_failure_mode: 'Local Buckling (Web)',
    overall_safety_factor: 1.85,
    safety_status: 'pass',
  },
  section_properties: {
    area_mm2: 740.0,
    moment_of_inertia_x_mm4: 3456000,
    moment_of_inertia_y_mm4: 245000,
    section_modulus_x_mm3: 34560,
    section_modulus_y_mm3: 6533,
    centroid_x_mm: 21.4,
    centroid_y_mm: 100.0,
    effective_width_web_mm: 178.5,
    effective_width_flange_mm: 68.2,
    radius_of_gyration_x_mm: 68.3,
    radius_of_gyration_y_mm: 18.2,
  },
  stress_analysis: {
    axial_stress_mpa: 67.6,
    bending_stress_mpa: 144.7,
    shear_stress_mpa: 27.0,
    von_mises_stress_mpa: 198.3,
    axial_stress_ratio: 0.193,
    bending_stress_ratio: 0.413,
    shear_stress_ratio: 0.134,
    axial_utilization_pct: 19.3,
    bending_utilization_pct: 41.3,
    shear_utilization_pct: 13.4,
  },
  buckling_analysis: {
    euler_buckling_load_kn: 156.2,
    local_buckling_stress_mpa: 189.4,
    distortional_buckling_load_kn: 78.5,
    governing_buckling_mode: 'Local Buckling (Web)',
    slenderness_ratio_x: 43.8,
    slenderness_ratio_y: 164.8,
  },
  combined_loading: {
    interaction_ratio: 0.72,
    interaction_equation: 'P/Pn + (8/9)(Mx/Mnx) <= 1.0',
    governing_combination: 'Axial + Bending',
    axial_capacity_kn: 259.0,
    moment_capacity_knm: 12.1,
    shear_capacity_kn: 74.8,
  },
  safety_factors: {
    sf_axial: 3.88,
    sf_bending: 2.42,
    sf_shear: 7.48,
    sf_buckling: 1.85,
    sf_combined: 1.39,
    sf_governing: 1.85,
    governing_check: 'Local Buckling (Web)',
    code_reference: 'AISI S100-16',
  },
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- SVG Section Diagram ---
function SectionDiagram({
  sectionType,
  webHeight,
  flangeWidth,
  lipLength,
  thickness,
}: {
  sectionType: SectionType
  webHeight: number
  flangeWidth: number
  lipLength: number
  thickness: number
}) {
  const w = 220
  const h = 180
  const pad = 30
  const drawW = w - pad * 2
  const drawH = h - pad * 2

  const scaleH = drawH / Math.max(webHeight || 200, 1)
  const scaleB = drawW / Math.max((flangeWidth || 75) * 2 + 20, 1)
  const scale = Math.min(scaleH, scaleB)

  const wh = Math.min((webHeight || 200) * scale, drawH)
  const fw = Math.min((flangeWidth || 75) * scale, drawW / 2)
  const ll = Math.min((lipLength || 20) * scale, drawH * 0.3)
  const t = Math.max(Math.min((thickness || 2) * scale, 12), 2)

  const cx = w / 2
  const top = (h - wh) / 2
  const bot = top + wh

  const strokeColor = 'hsl(212 96% 57%)'
  const dimColor = 'hsl(215 20% 65%)'
  const fillColor = 'hsl(212 96% 57% / 0.1)'

  function drawCChannel() {
    const leftX = cx - fw
    return (
      <g>
        <path
          d={`M ${leftX} ${top + ll} L ${leftX} ${top} L ${leftX + fw + t / 2} ${top} L ${leftX + fw + t / 2} ${top + t} L ${leftX + t} ${top + t} L ${leftX + t} ${bot - t} L ${leftX + fw + t / 2} ${bot - t} L ${leftX + fw + t / 2} ${bot} L ${leftX} ${bot} L ${leftX} ${bot - ll}`}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinejoin="miter"
        />
        {/* dimension: h */}
        <line x1={leftX + fw + 20} y1={top} x2={leftX + fw + 20} y2={bot} stroke={dimColor} strokeWidth="0.5" strokeDasharray="2 2" />
        <text x={leftX + fw + 26} y={top + wh / 2 + 3} fill={dimColor} fontSize="9" fontFamily="monospace">h</text>
        {/* dimension: b */}
        <line x1={leftX} y1={bot + 12} x2={leftX + fw + t / 2} y2={bot + 12} stroke={dimColor} strokeWidth="0.5" strokeDasharray="2 2" />
        <text x={leftX + fw / 2 - 2} y={bot + 22} fill={dimColor} fontSize="9" fontFamily="monospace">b</text>
        {/* dimension: d */}
        <line x1={leftX - 12} y1={top} x2={leftX - 12} y2={top + ll} stroke={dimColor} strokeWidth="0.5" strokeDasharray="2 2" />
        <text x={leftX - 22} y={top + ll / 2 + 3} fill={dimColor} fontSize="9" fontFamily="monospace">d</text>
        {/* dimension: t */}
        <text x={leftX + t + 4} y={top + wh / 2} fill={dimColor} fontSize="8" fontFamily="monospace">t</text>
      </g>
    )
  }

  function drawZSection() {
    const leftX = cx - fw / 2
    const rightX = cx + fw / 2
    return (
      <g>
        <path
          d={`M ${rightX + fw} ${top} L ${rightX} ${top} L ${rightX} ${top + t} L ${rightX + fw - t} ${top + t} L ${rightX + fw - t} ${top} M ${rightX} ${top} L ${rightX} ${bot} M ${leftX} ${bot} L ${leftX - fw} ${bot} L ${leftX - fw} ${bot - t} L ${leftX} ${bot - t}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinejoin="miter"
        />
        <rect x={rightX - t / 2} y={top} width={t} height={wh} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <rect x={rightX} y={top} width={fw - t} height={t} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <rect x={leftX - fw} y={bot - t} width={fw} height={t} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <text x={rightX + fw + 6} y={top + wh / 2 + 3} fill={dimColor} fontSize="9" fontFamily="monospace">h</text>
        <text x={rightX + fw / 2 - 2} y={top - 6} fill={dimColor} fontSize="9" fontFamily="monospace">b</text>
      </g>
    )
  }

  function drawHat() {
    const leftW = cx - fw
    const rightW = cx + fw
    const flangeExt = fw * 0.6
    return (
      <g>
        <path
          d={`M ${leftW - flangeExt} ${bot} L ${leftW - flangeExt} ${bot - t} L ${leftW} ${bot - t} L ${leftW} ${top + t} L ${rightW} ${top + t} L ${rightW} ${bot - t} L ${rightW + flangeExt} ${bot - t} L ${rightW + flangeExt} ${bot} L ${rightW} ${bot} L ${rightW - t} ${bot} L ${rightW - t} ${top} L ${leftW + t} ${top} L ${leftW + t} ${bot} L ${leftW} ${bot} Z`}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinejoin="miter"
        />
        <text x={rightW + flangeExt + 6} y={top + wh / 2 + 3} fill={dimColor} fontSize="9" fontFamily="monospace">h</text>
        <text x={cx - 2} y={top - 6} fill={dimColor} fontSize="9" fontFamily="monospace">b</text>
      </g>
    )
  }

  function drawIBeam() {
    return (
      <g>
        <rect x={cx - fw} y={top} width={fw * 2} height={t} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <rect x={cx - t / 2} y={top + t} width={t} height={wh - 2 * t} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <rect x={cx - fw} y={bot - t} width={fw * 2} height={t} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <text x={cx + fw + 6} y={top + wh / 2 + 3} fill={dimColor} fontSize="9" fontFamily="monospace">h</text>
        <text x={cx - 2} y={top - 6} fill={dimColor} fontSize="9" fontFamily="monospace">b</text>
        <text x={cx + t / 2 + 4} y={top + wh / 2} fill={dimColor} fontSize="8" fontFamily="monospace">t</text>
      </g>
    )
  }

  function drawCustom() {
    return (
      <g>
        <rect x={cx - fw / 2} y={top} width={fw} height={wh} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
        <text x={cx + fw / 2 + 8} y={top + wh / 2 + 3} fill={dimColor} fontSize="9" fontFamily="monospace">h</text>
        <text x={cx - 2} y={top - 6} fill={dimColor} fontSize="9" fontFamily="monospace">b</text>
      </g>
    )
  }

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto max-h-[180px]" preserveAspectRatio="xMidYMid meet">
      {sectionType === 'C-channel' && drawCChannel()}
      {sectionType === 'Z-section' && drawZSection()}
      {sectionType === 'Hat' && drawHat()}
      {sectionType === 'I-beam' && drawIBeam()}
      {sectionType === 'Custom' && drawCustom()}
    </svg>
  )
}

// --- Property Table Row ---
function PropRow({ label, value, unit }: { label: string; value: number | string | undefined; unit: string }) {
  const displayVal = typeof value === 'number' ? (Number.isInteger(value) ? value.toString() : value.toFixed(value < 1 ? 4 : 2)) : (value ?? '-')
  return (
    <div className="flex items-center justify-between py-1.5 px-2 text-sm hover:bg-secondary/50 transition-colors">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono text-foreground">
        {displayVal} <span className="text-muted-foreground text-xs">{unit}</span>
      </span>
    </div>
  )
}

// --- Utilization Bar ---
function UtilBar({ label, pct, stressValue, unit }: { label: string; pct: number; stressValue?: number; unit?: string }) {
  const p = Math.min(Math.max(pct ?? 0, 0), 100)
  const color = p >= 90 ? 'bg-red-500' : p >= 70 ? 'bg-amber-500' : p >= 50 ? 'bg-yellow-500' : 'bg-emerald-500'
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-foreground">
          {stressValue !== undefined ? `${stressValue.toFixed(1)} ${unit ?? 'MPa'} ` : ''}{p.toFixed(1)}%
        </span>
      </div>
      <div className="w-full h-2 bg-secondary rounded-sm overflow-hidden">
        <div className={cn('h-full transition-all duration-500', color)} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}

// --- Expandable Section Card ---
function ExpandableCard({
  title,
  icon,
  children,
  defaultOpen = false,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="border border-border bg-card">
        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-secondary/30 transition-colors">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              {icon}
              {title}
            </div>
            {open ? <HiOutlineChevronUp className="h-4 w-4 text-muted-foreground" /> : <HiOutlineChevronDown className="h-4 w-4 text-muted-foreground" />}
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Separator />
          <div className="p-4">{children}</div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

// --- Numeric Input Field ---
function NumField({
  id,
  label,
  value,
  onChange,
  unit,
  step,
  placeholder,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (val: string) => void
  unit: string
  step?: string
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label} <span className="text-xs opacity-60">({unit})</span>
      </Label>
      <Input
        id={id}
        type="number"
        step={step ?? '0.1'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? '0'}
        disabled={disabled}
        className="h-8 text-sm font-mono bg-secondary/50 border-border"
      />
    </div>
  )
}

// --- Safety Status Badge ---
function SafetyBadge({ status, factor }: { status?: string; factor?: number }) {
  const s = (status ?? '').toLowerCase()
  const f = factor ?? 0
  if (s === 'pass' || f >= 1.67) {
    return (
      <Badge className="bg-emerald-900/50 text-emerald-400 border border-emerald-700/50 hover:bg-emerald-900/50">
        <HiOutlineCheckCircle className="h-3.5 w-3.5 mr-1" />
        PASS ({f.toFixed(2)})
      </Badge>
    )
  }
  if (s === 'warning' || (f >= 1.0 && f < 1.67)) {
    return (
      <Badge className="bg-amber-900/50 text-amber-400 border border-amber-700/50 hover:bg-amber-900/50">
        <HiOutlineExclamationTriangle className="h-3.5 w-3.5 mr-1" />
        WARNING ({f.toFixed(2)})
      </Badge>
    )
  }
  return (
    <Badge className="bg-red-900/50 text-red-400 border border-red-700/50 hover:bg-red-900/50">
      <HiOutlineXCircle className="h-3.5 w-3.5 mr-1" />
      FAIL ({f.toFixed(2)})
    </Badge>
  )
}

// --- Main Page ---
export default function Page() {
  // Form state
  const [sectionType, setSectionType] = useState<SectionType>('C-channel')
  const [geometry, setGeometry] = useState<GeometryForm>({
    web_height: '200',
    flange_width: '75',
    lip_length: '20',
    thickness: '2',
    corner_radius: '3',
  })
  const [material, setMaterial] = useState<MaterialForm>({
    yield_strength: '350',
    elastic_modulus: '200',
    poissons_ratio: '0.3',
  })
  const [loading, setLoading] = useState<LoadingForm>({
    axial_force: '50',
    bending_moment: '5',
    shear_force: '10',
  })
  const [loadToggles, setLoadToggles] = useState<LoadToggles>({
    axial: true,
    bending: true,
    shear: true,
  })

  // UI state
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [historyIdCounter, setHistoryIdCounter] = useState(1)

  // Displayed result (sample vs real)
  const displayResult = showSample ? SAMPLE_RESULT : analysisResult

  const updateGeometry = useCallback((key: keyof GeometryForm, val: string) => {
    setGeometry((prev) => ({ ...prev, [key]: val }))
  }, [])

  const updateMaterial = useCallback((key: keyof MaterialForm, val: string) => {
    setMaterial((prev) => ({ ...prev, [key]: val }))
  }, [])

  const updateLoading = useCallback((key: keyof LoadingForm, val: string) => {
    setLoading((prev) => ({ ...prev, [key]: val }))
  }, [])

  // --- Calculate ---
  const handleCalculate = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const axialPart = loadToggles.axial ? `axial_force=${loading.axial_force || '0'}kN` : ''
    const bendingPart = loadToggles.bending ? `bending_moment=${loading.bending_moment || '0'}kN*m` : ''
    const shearPart = loadToggles.shear ? `shear_force=${loading.shear_force || '0'}kN` : ''
    const loadParts = [axialPart, bendingPart, shearPart].filter(Boolean).join(', ')

    const message = `Analyze this thin-walled section:
Section Type: ${sectionType}
Geometry: web_height=${geometry.web_height || '0'}mm, flange_width=${geometry.flange_width || '0'}mm, lip_length=${geometry.lip_length || '0'}mm, thickness=${geometry.thickness || '0'}mm, corner_radius=${geometry.corner_radius || '0'}mm
Material: yield_strength=${material.yield_strength || '0'}MPa, elastic_modulus=${material.elastic_modulus || '0'}GPa, poissons_ratio=${material.poissons_ratio || '0'}
Loading: ${loadParts || 'none'}`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        let data = result?.response?.result
        if (!data || typeof data !== 'object' || !data.summary) {
          data = result?.response as unknown as AnalysisResult
        }
        if (!data || typeof data !== 'object' || !data.summary) {
          if (result.raw_response) {
            try {
              const parsed = JSON.parse(result.raw_response)
              data = parsed?.response?.result ?? parsed?.result ?? parsed
            } catch {
              // ignore
            }
          }
        }
        if (data && typeof data === 'object' && data.summary) {
          const typedData = data as AnalysisResult
          setAnalysisResult(typedData)
          setShowSample(false)
          const now = new Date()
          const ts = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
          setHistory((prev) => [
            {
              id: historyIdCounter,
              sectionType,
              geometry: { ...geometry },
              material: { ...material },
              loading: { ...loading },
              result: typedData,
              timestamp: ts,
            },
            ...prev,
          ])
          setHistoryIdCounter((prev) => prev + 1)
        } else {
          setError('Unexpected response format. Check inputs and retry.')
        }
      } else {
        setError(result.error ?? 'Agent returned an error. Check inputs and retry.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error. Check inputs and retry.')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [sectionType, geometry, material, loading, loadToggles, historyIdCounter])

  const handleNewAnalysis = useCallback(() => {
    setAnalysisResult(null)
    setError(null)
    setShowSample(false)
    setGeometry({ web_height: '200', flange_width: '75', lip_length: '20', thickness: '2', corner_radius: '3' })
    setMaterial({ yield_strength: '350', elastic_modulus: '200', poissons_ratio: '0.3' })
    setLoading({ axial_force: '50', bending_moment: '5', shear_force: '10' })
    setLoadToggles({ axial: true, bending: true, shear: true })
    setSectionType('C-channel')
  }, [])

  const loadHistoryEntry = useCallback((entry: HistoryEntry) => {
    setSectionType(entry.sectionType)
    setGeometry({ ...entry.geometry })
    setMaterial({ ...entry.material })
    setLoading({ ...entry.loading })
    setAnalysisResult(entry.result)
    setShowSample(false)
    setError(null)
  }, [])

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col">
          {/* === HEADER === */}
          <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur-sm">
            <div className="max-w-[1600px] mx-auto px-4 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 bg-secondary border border-border">
                  <TbBoxModel2 className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <h1 className="text-base font-bold tracking-tight leading-none">ThinWall MaxLoad Calculator</h1>
                  <p className="text-xs text-muted-foreground mt-0.5">Structural analysis for thin-walled sections</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                  <Switch
                    id="sample-toggle"
                    checked={showSample}
                    onCheckedChange={(val) => setShowSample(val)}
                  />
                </div>
                <Separator orientation="vertical" className="h-6" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHistoryOpen((p) => !p)}
                  className="h-8 text-xs gap-1"
                >
                  <HiOutlineClock className="h-3.5 w-3.5" />
                  History
                  {history.length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">{history.length}</Badge>
                  )}
                </Button>
              </div>
            </div>
          </header>

          {/* === MAIN CONTENT === */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left Panel + Right Panel */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
              {/* LEFT PANEL — INPUTS */}
              <div className="lg:w-[420px] xl:w-[460px] flex-shrink-0 border-r border-border overflow-y-auto">
                <ScrollArea className="h-full">
                  <div className="p-4 space-y-4">
                    {/* Section Type Selector */}
                    <div>
                      <Label className="text-xs text-muted-foreground mb-2 block">Section Type</Label>
                      <div className="flex flex-wrap gap-1">
                        {SECTION_TYPES.map((st) => (
                          <button
                            key={st}
                            onClick={() => setSectionType(st)}
                            className={cn(
                              'px-3 py-1.5 text-xs font-medium border transition-all',
                              sectionType === st
                                ? 'bg-foreground text-background border-foreground'
                                : 'bg-secondary/50 text-muted-foreground border-border hover:bg-secondary hover:text-foreground'
                            )}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Geometry Card */}
                    <Card className="border border-border bg-card">
                      <CardHeader className="pb-2 pt-3 px-4">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <TbRulerMeasure className="h-4 w-4 text-muted-foreground" />
                          Geometry
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4 space-y-4">
                        {/* SVG Diagram */}
                        <div className="bg-secondary/30 border border-border p-2">
                          <SectionDiagram
                            sectionType={sectionType}
                            webHeight={parseFloat(geometry.web_height) || 200}
                            flangeWidth={parseFloat(geometry.flange_width) || 75}
                            lipLength={parseFloat(geometry.lip_length) || 20}
                            thickness={parseFloat(geometry.thickness) || 2}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <NumField id="web_height" label="Web Height" value={geometry.web_height} onChange={(v) => updateGeometry('web_height', v)} unit="mm" step="1" />
                          <NumField id="flange_width" label="Flange Width" value={geometry.flange_width} onChange={(v) => updateGeometry('flange_width', v)} unit="mm" step="1" />
                          <NumField id="lip_length" label="Lip Length" value={geometry.lip_length} onChange={(v) => updateGeometry('lip_length', v)} unit="mm" step="1" />
                          <NumField id="thickness" label="Thickness" value={geometry.thickness} onChange={(v) => updateGeometry('thickness', v)} unit="mm" step="0.1" />
                          <NumField id="corner_radius" label="Corner Radius" value={geometry.corner_radius} onChange={(v) => updateGeometry('corner_radius', v)} unit="mm" step="0.5" />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Material Properties Card */}
                    <Card className="border border-border bg-card">
                      <CardHeader className="pb-2 pt-3 px-4">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <HiOutlineBeaker className="h-4 w-4 text-muted-foreground" />
                          Material Properties
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <div className="grid grid-cols-3 gap-3">
                          <NumField id="yield_strength" label="Yield Strength" value={material.yield_strength} onChange={(v) => updateMaterial('yield_strength', v)} unit="MPa" step="10" />
                          <NumField id="elastic_modulus" label="Elastic Mod." value={material.elastic_modulus} onChange={(v) => updateMaterial('elastic_modulus', v)} unit="GPa" step="1" />
                          <NumField id="poissons_ratio" label="Poisson's Ratio" value={material.poissons_ratio} onChange={(v) => updateMaterial('poissons_ratio', v)} unit="-" step="0.01" />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Loading Conditions Card */}
                    <Card className="border border-border bg-card">
                      <CardHeader className="pb-2 pt-3 px-4">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <HiOutlineBolt className="h-4 w-4 text-muted-foreground" />
                          Loading Conditions
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4 space-y-3">
                        {/* Axial */}
                        <div className="flex items-end gap-3">
                          <div className="flex-1">
                            <NumField
                              id="axial_force"
                              label="Axial Force"
                              value={loading.axial_force}
                              onChange={(v) => updateLoading('axial_force', v)}
                              unit="kN"
                              step="1"
                              disabled={!loadToggles.axial}
                            />
                          </div>
                          <div className="pb-1">
                            <Switch
                              checked={loadToggles.axial}
                              onCheckedChange={(v) => setLoadToggles((prev) => ({ ...prev, axial: v }))}
                            />
                          </div>
                        </div>
                        {/* Bending */}
                        <div className="flex items-end gap-3">
                          <div className="flex-1">
                            <NumField
                              id="bending_moment"
                              label="Bending Moment"
                              value={loading.bending_moment}
                              onChange={(v) => updateLoading('bending_moment', v)}
                              unit="kN*m"
                              step="0.5"
                              disabled={!loadToggles.bending}
                            />
                          </div>
                          <div className="pb-1">
                            <Switch
                              checked={loadToggles.bending}
                              onCheckedChange={(v) => setLoadToggles((prev) => ({ ...prev, bending: v }))}
                            />
                          </div>
                        </div>
                        {/* Shear */}
                        <div className="flex items-end gap-3">
                          <div className="flex-1">
                            <NumField
                              id="shear_force"
                              label="Shear Force"
                              value={loading.shear_force}
                              onChange={(v) => updateLoading('shear_force', v)}
                              unit="kN"
                              step="1"
                              disabled={!loadToggles.shear}
                            />
                          </div>
                          <div className="pb-1">
                            <Switch
                              checked={loadToggles.shear}
                              onCheckedChange={(v) => setLoadToggles((prev) => ({ ...prev, shear: v }))}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* CTA Buttons */}
                    <div className="space-y-2">
                      <Button
                        onClick={handleCalculate}
                        disabled={isLoading}
                        className="w-full h-10 font-medium text-sm"
                      >
                        {isLoading ? (
                          <>
                            <LuLoader2 className="h-4 w-4 mr-2 animate-spin" />
                            Analyzing Section...
                          </>
                        ) : (
                          <>
                            <HiOutlineCalculator className="h-4 w-4 mr-2" />
                            Calculate Max Load
                          </>
                        )}
                      </Button>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={handleNewAnalysis} className="flex-1 text-xs h-8">
                          <HiOutlineArrowPath className="h-3.5 w-3.5 mr-1" />
                          New Analysis
                        </Button>
                      </div>
                    </div>

                    {/* Agent Info */}
                    <Card className="border border-border bg-card">
                      <CardContent className="px-4 py-3">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className={cn('h-2 w-2 rounded-full', activeAgentId ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/40')} />
                            <span className="text-muted-foreground">Structural Analysis Agent</span>
                          </div>
                          <span className="text-muted-foreground font-mono text-[10px]">{AGENT_ID.slice(0, 8)}...</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </ScrollArea>
              </div>

              {/* RIGHT PANEL — RESULTS */}
              <div className="flex-1 overflow-y-auto">
                <ScrollArea className="h-full">
                  <div className="p-4 space-y-4 max-w-[800px] mx-auto">
                    {/* Error State */}
                    {error && (
                      <Card className="border border-red-800/50 bg-red-950/30">
                        <CardContent className="px-4 py-3 flex items-start gap-3">
                          <HiOutlineExclamationTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-red-400">Analysis Failed</p>
                            <p className="text-xs text-red-400/70 mt-0.5">{error}</p>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Loading State */}
                    {isLoading && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 px-1">
                          <LuLoader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">Analyzing section...</span>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <Skeleton className="h-24" />
                          <Skeleton className="h-24" />
                          <Skeleton className="h-24" />
                        </div>
                        <Skeleton className="h-40" />
                        <Skeleton className="h-32" />
                      </div>
                    )}

                    {/* Empty State */}
                    {!isLoading && !displayResult && !error && (
                      <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-16 h-16 flex items-center justify-center bg-secondary border border-border mb-4">
                          <TbColumns3 className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <h3 className="text-base font-medium mb-1">No Analysis Results</h3>
                        <p className="text-sm text-muted-foreground max-w-sm">
                          Enter section parameters and click Calculate to begin. Toggle Sample Data to preview the output format.
                        </p>
                      </div>
                    )}

                    {/* Results Display */}
                    {!isLoading && displayResult && (
                      <>
                        {/* Summary Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {/* Max Allowable Load */}
                          <Card className="border border-border bg-card">
                            <CardContent className="px-4 py-4">
                              <p className="text-xs text-muted-foreground mb-1">Max Allowable Load</p>
                              <p className="text-3xl font-bold font-mono tracking-tight">
                                {displayResult?.summary?.max_allowable_load_kn?.toFixed(1) ?? '-'}
                              </p>
                              <p className="text-xs text-muted-foreground">kN</p>
                            </CardContent>
                          </Card>

                          {/* Governing Failure Mode */}
                          <Card className="border border-border bg-card">
                            <CardContent className="px-4 py-4">
                              <p className="text-xs text-muted-foreground mb-1">Governing Failure Mode</p>
                              <Badge variant="outline" className="mt-1 text-xs">
                                {displayResult?.summary?.governing_failure_mode ?? '-'}
                              </Badge>
                            </CardContent>
                          </Card>

                          {/* Safety Factor */}
                          <Card className="border border-border bg-card">
                            <CardContent className="px-4 py-4">
                              <p className="text-xs text-muted-foreground mb-1">Overall Safety Factor</p>
                              <div className="mt-1">
                                <SafetyBadge
                                  status={displayResult?.summary?.safety_status}
                                  factor={displayResult?.summary?.overall_safety_factor}
                                />
                              </div>
                            </CardContent>
                          </Card>
                        </div>

                        {/* Section Properties */}
                        <ExpandableCard
                          title="Section Properties"
                          icon={<TbRulerMeasure className="h-4 w-4 text-muted-foreground" />}
                          defaultOpen
                        >
                          <div className="divide-y divide-border">
                            <PropRow label="Cross-sectional Area" value={displayResult?.section_properties?.area_mm2} unit="mm2" />
                            <PropRow label="Moment of Inertia (X)" value={displayResult?.section_properties?.moment_of_inertia_x_mm4} unit="mm4" />
                            <PropRow label="Moment of Inertia (Y)" value={displayResult?.section_properties?.moment_of_inertia_y_mm4} unit="mm4" />
                            <PropRow label="Section Modulus (X)" value={displayResult?.section_properties?.section_modulus_x_mm3} unit="mm3" />
                            <PropRow label="Section Modulus (Y)" value={displayResult?.section_properties?.section_modulus_y_mm3} unit="mm3" />
                            <PropRow label="Centroid X" value={displayResult?.section_properties?.centroid_x_mm} unit="mm" />
                            <PropRow label="Centroid Y" value={displayResult?.section_properties?.centroid_y_mm} unit="mm" />
                            <PropRow label="Effective Width (Web)" value={displayResult?.section_properties?.effective_width_web_mm} unit="mm" />
                            <PropRow label="Effective Width (Flange)" value={displayResult?.section_properties?.effective_width_flange_mm} unit="mm" />
                            <PropRow label="Radius of Gyration (X)" value={displayResult?.section_properties?.radius_of_gyration_x_mm} unit="mm" />
                            <PropRow label="Radius of Gyration (Y)" value={displayResult?.section_properties?.radius_of_gyration_y_mm} unit="mm" />
                          </div>
                        </ExpandableCard>

                        {/* Stress Analysis */}
                        <ExpandableCard
                          title="Stress Analysis"
                          icon={<HiOutlineBolt className="h-4 w-4 text-muted-foreground" />}
                          defaultOpen
                        >
                          <div className="space-y-4">
                            {/* Stresses table */}
                            <div className="divide-y divide-border">
                              <PropRow label="Axial Stress" value={displayResult?.stress_analysis?.axial_stress_mpa} unit="MPa" />
                              <PropRow label="Bending Stress" value={displayResult?.stress_analysis?.bending_stress_mpa} unit="MPa" />
                              <PropRow label="Shear Stress" value={displayResult?.stress_analysis?.shear_stress_mpa} unit="MPa" />
                              <PropRow label="Von Mises Stress" value={displayResult?.stress_analysis?.von_mises_stress_mpa} unit="MPa" />
                            </div>
                            <Separator />
                            <div className="space-y-1 mb-1">
                              <p className="text-xs text-muted-foreground font-medium">Stress Ratios</p>
                            </div>
                            <div className="divide-y divide-border">
                              <PropRow label="Axial Stress Ratio" value={displayResult?.stress_analysis?.axial_stress_ratio} unit="-" />
                              <PropRow label="Bending Stress Ratio" value={displayResult?.stress_analysis?.bending_stress_ratio} unit="-" />
                              <PropRow label="Shear Stress Ratio" value={displayResult?.stress_analysis?.shear_stress_ratio} unit="-" />
                            </div>
                            <Separator />
                            <div className="space-y-1 mb-1">
                              <p className="text-xs text-muted-foreground font-medium">Utilization</p>
                            </div>
                            <div className="space-y-3">
                              <UtilBar
                                label="Axial"
                                pct={displayResult?.stress_analysis?.axial_utilization_pct ?? 0}
                                stressValue={displayResult?.stress_analysis?.axial_stress_mpa}
                                unit="MPa"
                              />
                              <UtilBar
                                label="Bending"
                                pct={displayResult?.stress_analysis?.bending_utilization_pct ?? 0}
                                stressValue={displayResult?.stress_analysis?.bending_stress_mpa}
                                unit="MPa"
                              />
                              <UtilBar
                                label="Shear"
                                pct={displayResult?.stress_analysis?.shear_utilization_pct ?? 0}
                                stressValue={displayResult?.stress_analysis?.shear_stress_mpa}
                                unit="MPa"
                              />
                            </div>
                          </div>
                        </ExpandableCard>

                        {/* Buckling Analysis */}
                        <ExpandableCard
                          title="Buckling Analysis"
                          icon={<HiOutlineCube className="h-4 w-4 text-muted-foreground" />}
                        >
                          <div className="divide-y divide-border">
                            <PropRow label="Euler Buckling Load" value={displayResult?.buckling_analysis?.euler_buckling_load_kn} unit="kN" />
                            <PropRow label="Local Buckling Stress" value={displayResult?.buckling_analysis?.local_buckling_stress_mpa} unit="MPa" />
                            <PropRow label="Distortional Buckling Load" value={displayResult?.buckling_analysis?.distortional_buckling_load_kn} unit="kN" />
                            <div className="flex items-center justify-between py-1.5 px-2 text-sm hover:bg-secondary/50 transition-colors">
                              <span className="text-muted-foreground">Governing Buckling Mode</span>
                              <Badge variant="outline" className="text-xs">{displayResult?.buckling_analysis?.governing_buckling_mode ?? '-'}</Badge>
                            </div>
                            <PropRow label="Slenderness Ratio (X)" value={displayResult?.buckling_analysis?.slenderness_ratio_x} unit="-" />
                            <PropRow label="Slenderness Ratio (Y)" value={displayResult?.buckling_analysis?.slenderness_ratio_y} unit="-" />
                          </div>
                        </ExpandableCard>

                        {/* Combined Loading */}
                        <ExpandableCard
                          title="Combined Loading"
                          icon={<HiOutlineDocumentText className="h-4 w-4 text-muted-foreground" />}
                        >
                          <div className="space-y-3">
                            {/* Interaction Ratio */}
                            <div className="bg-secondary/30 border border-border p-3">
                              <p className="text-xs text-muted-foreground mb-1">Interaction Ratio</p>
                              <div className="flex items-end gap-2">
                                <span className="text-2xl font-bold font-mono">{displayResult?.combined_loading?.interaction_ratio?.toFixed(3) ?? '-'}</span>
                                <span className="text-xs text-muted-foreground mb-1">/ 1.000</span>
                              </div>
                              <div className="mt-2">
                                <Progress value={Math.min((displayResult?.combined_loading?.interaction_ratio ?? 0) * 100, 100)} className="h-2" />
                              </div>
                            </div>
                            <div className="divide-y divide-border">
                              <div className="flex items-center justify-between py-1.5 px-2 text-sm hover:bg-secondary/50 transition-colors">
                                <span className="text-muted-foreground">Interaction Equation</span>
                                <span className="font-mono text-xs text-foreground">{displayResult?.combined_loading?.interaction_equation ?? '-'}</span>
                              </div>
                              <div className="flex items-center justify-between py-1.5 px-2 text-sm hover:bg-secondary/50 transition-colors">
                                <span className="text-muted-foreground">Governing Combination</span>
                                <Badge variant="outline" className="text-xs">{displayResult?.combined_loading?.governing_combination ?? '-'}</Badge>
                              </div>
                              <PropRow label="Axial Capacity" value={displayResult?.combined_loading?.axial_capacity_kn} unit="kN" />
                              <PropRow label="Moment Capacity" value={displayResult?.combined_loading?.moment_capacity_knm} unit="kN*m" />
                              <PropRow label="Shear Capacity" value={displayResult?.combined_loading?.shear_capacity_kn} unit="kN" />
                            </div>
                          </div>
                        </ExpandableCard>

                        {/* Safety Factors */}
                        <ExpandableCard
                          title="Safety Factors"
                          icon={<HiOutlineShieldCheck className="h-4 w-4 text-muted-foreground" />}
                        >
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                              {([
                                ['Axial', displayResult?.safety_factors?.sf_axial],
                                ['Bending', displayResult?.safety_factors?.sf_bending],
                                ['Shear', displayResult?.safety_factors?.sf_shear],
                                ['Buckling', displayResult?.safety_factors?.sf_buckling],
                                ['Combined', displayResult?.safety_factors?.sf_combined],
                                ['Governing', displayResult?.safety_factors?.sf_governing],
                              ] as [string, number | undefined][]).map(([label, val]) => {
                                const v = val ?? 0
                                const statusColor = v >= 1.67 ? 'border-emerald-700/50 bg-emerald-950/20' : v >= 1.0 ? 'border-amber-700/50 bg-amber-950/20' : 'border-red-700/50 bg-red-950/20'
                                const textColor = v >= 1.67 ? 'text-emerald-400' : v >= 1.0 ? 'text-amber-400' : 'text-red-400'
                                return (
                                  <div key={label} className={cn('border p-3', statusColor)}>
                                    <p className="text-xs text-muted-foreground">{label}</p>
                                    <p className={cn('text-lg font-bold font-mono', textColor)}>{v.toFixed(2)}</p>
                                  </div>
                                )
                              })}
                            </div>
                            <Separator />
                            <div className="divide-y divide-border">
                              <div className="flex items-center justify-between py-1.5 px-2 text-sm hover:bg-secondary/50 transition-colors">
                                <span className="text-muted-foreground">Governing Check</span>
                                <Badge variant="outline" className="text-xs">{displayResult?.safety_factors?.governing_check ?? '-'}</Badge>
                              </div>
                              <div className="flex items-center justify-between py-1.5 px-2 text-sm hover:bg-secondary/50 transition-colors">
                                <span className="text-muted-foreground">Code Reference</span>
                                <span className="font-mono text-xs text-foreground">{displayResult?.safety_factors?.code_reference ?? '-'}</span>
                              </div>
                            </div>
                          </div>
                        </ExpandableCard>
                      </>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>

            {/* HISTORY SIDEBAR */}
            {historyOpen && (
              <div className="w-[280px] flex-shrink-0 border-l border-border bg-card flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <HiOutlineClock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">History</span>
                    <Badge variant="secondary" className="h-4 px-1 text-[10px]">{history.length}</Badge>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(false)} className="h-6 w-6 p-0">
                    <HiOutlineChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-2 space-y-1">
                    {history.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-xs text-muted-foreground">No analyses yet</p>
                      </div>
                    )}
                    {history.map((entry) => {
                      const sf = entry.result?.summary?.overall_safety_factor ?? 0
                      const sfColor = sf >= 1.67 ? 'text-emerald-400' : sf >= 1.0 ? 'text-amber-400' : 'text-red-400'
                      return (
                        <button
                          key={entry.id}
                          onClick={() => loadHistoryEntry(entry)}
                          className="w-full text-left p-2.5 border border-border hover:bg-secondary/50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium">{entry.sectionType}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{entry.timestamp}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {entry.result?.summary?.max_allowable_load_kn?.toFixed(1) ?? '-'} kN
                            </span>
                            <span className={cn('text-xs font-mono font-bold', sfColor)}>
                              SF {sf.toFixed(2)}
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </ScrollArea>
                {history.length > 0 && (
                  <div className="p-2 border-t border-border">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setHistory([])}
                      className="w-full text-xs h-7 text-destructive-foreground"
                    >
                      <HiOutlineTrash className="h-3 w-3 mr-1" />
                      Clear History
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  )
}
