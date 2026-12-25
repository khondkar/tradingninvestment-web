import type {ReactElement} from 'react'
export function makeStudy(data: unknown, dashboard?:typeof import("./SectorDashboard").dashboard): {Page:()=>ReactElement, embed:(id:string)=>ReactElement}
