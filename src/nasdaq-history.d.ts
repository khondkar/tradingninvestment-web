declare module 'virtual:nasdaq-history' {
  const data: ReturnType<typeof import('../scripts/nasdaq-history').nasdaqHistory>
  export default data
}
