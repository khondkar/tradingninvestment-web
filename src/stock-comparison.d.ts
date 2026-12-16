declare module 'virtual:stock-comparison/*' {
  const data: Pick<import('react').ComponentProps<typeof import('./components/research/RiskHistoryPanel').default>, 'history' | 'episodes'>
  export default data
}
