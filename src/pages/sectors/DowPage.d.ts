import type {ReactElement} from 'react'
export function makeStudy(data: unknown): {Page:()=>ReactElement, embed:(id:string)=>ReactElement}
