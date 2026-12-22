export default function ResearchUsage({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? 'h2' : 'h3'
  return (
    <div
      style={{
        paddingTop: '18px',
        borderTop: '1px solid #dfe8f3',
      }}
    >
      <Heading
        style={{
          margin: '0 0 10px',
          color: '#10233f',
          fontSize: '17px',
        }}
      >
        Usage &amp; Licensing
      </Heading>

      <p
        style={{
          margin: '0 0 10px',
          color: '#66768a',
          fontSize: "15px",
          lineHeight: 1.7,
        }}
      >
        This TradingNInvestment research visualization and associated
        analysis are provided for personal, educational, and
        non-commercial research use with appropriate
        TradingNInvestment attribution.
      </p>

      <p
        style={{
          margin: '0 0 10px',
          color: '#45566b',
          fontSize: "15px",
          fontWeight: 750,
          lineHeight: 1.7,
        }}
      >
        Commercial reproduction, redistribution, resale, publication
        in commercial products or services, or removal of
        TradingNInvestment attribution requires prior permission.
      </p>

      <p
        style={{
          margin: '0 0 10px',
          color: '#66768a',
          fontSize: "15px",
          lineHeight: 1.7,
        }}
      >
        For commercial licensing, publishing permissions, data
        partnerships, or other usage requests,{' '}
        <a
          href="/contact"
          style={{
            color: '#1677ff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Contact TradingNInvestment →
        </a>
      </p>

      <p
        style={{
          margin: 0,
          color: '#8794a5',
          fontSize: "13px",
          lineHeight: 1.65,
        }}
      >
        Underlying market data may be subject to separate third-party
        data-provider terms. TradingNInvestment permission applies to
        TradingNInvestment's original visualization, presentation,
        analysis, and associated research materials and does not grant
        rights to third-party data.
      </p>
    </div>
  )
}
