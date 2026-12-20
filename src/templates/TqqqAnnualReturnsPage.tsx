import type { LeveragedEtfAnnualReturnsPageProps } from './LeveragedEtfAnnualReturnsPage'
import GenericAnnualReturnsPage from './GenericAnnualReturnsPage'
import LeveragedEtfAnnualReturnsFAQ from '../components/research/LeveragedEtfAnnualReturnsFAQ'
import TqqqSections, { TqqqIntro } from '../components/research/TqqqSections'
import '../components/research/SoxlHoldings.css' // Shared market tools and download controls.

// Keep the TQQQ research board and the other leveraged funds in separate route bundles.
export default function TqqqAnnualReturnsPage({
  config, dataset, benchmarkDataset, benchmarkName, returnMethodsData,
}: LeveragedEtfAnnualReturnsPageProps) {
  if (!returnMethodsData) throw Error('Missing TQQQ return history')
  return <GenericAnnualReturnsPage
    config={config} dataset={dataset} benchmarkDataset={benchmarkDataset} benchmarkName={benchmarkName}
    introContent={<TqqqIntro methods={returnMethodsData}/>}
    researchBody={<>
      <TqqqSections config={config} methods={returnMethodsData} annual={dataset} benchmark={benchmarkDataset}/>
      <LeveragedEtfAnnualReturnsFAQ config={config} dataset={dataset} benchmarkName={benchmarkName}/>
    </>}
  />
}
