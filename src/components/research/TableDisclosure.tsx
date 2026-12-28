import { createContext, useContext, type ReactNode, type Ref } from 'react'

// Shared research tools also appear on pages that show their results inline.
export const CompactTables = createContext(false)

type Props = {
  label: ReactNode
  children: ReactNode
  className?: string
  detailsRef?: Ref<HTMLDetailsElement>
}

export default function TableDisclosure({ label, children, className = '', detailsRef }: Props) {
  if (!useContext(CompactTables)) return <>{children}</>
  return <details className={'mr-data-table ' + className} ref={detailsRef}>
    <summary>
      <svg className="mr-table-icon" width="18" height="18" viewBox="0 0 20 20" fill="none"
        stroke="currentColor" strokeWidth="1.65" aria-hidden="true">
        <rect x="2" y="3" width="16" height="14" rx="2"/>
        <path d="M2 8h16M2 12.5h16M8 8v9"/>
      </svg>
      <span>{label}</span>
      <svg className="mr-table-chevron" width="18" height="18" viewBox="0 0 20 20" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 8 5 5 5-5"/>
      </svg>
    </summary>
    {children}
  </details>
}
