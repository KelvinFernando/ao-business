import industryTree from './naics.json'

export { industryTree }
export type IndustryPick = { sector: string; subsector: string; industry: string }
export const industryPaths = new Map<string, IndustryPick>()
for (const sector of industryTree) {
  for (const subsector of sector.children) {
    for (const industry of subsector.children) {
      industryPaths.set(industry, { sector: sector.name, subsector: subsector.name, industry })
    }
  }
}
export const industryPath = (leaf: string): IndustryPick =>
  industryPaths.get(leaf) ?? { sector: '', subsector: '', industry: '' }
export const industryLeaves = [...industryPaths.keys()].sort()

// Keep existing prototype sessions when the old choice identifies one Canadian industry.
const previousNames = new Map(industryLeaves.map(label => [label.slice(0, -9), label]))
for (const [name, code] of Object.entries({
  'Bakery that sells to the public': '311811',
  'Bakery that sells to stores and restaurants': '311814',
  'Restaurants (full service)': '722511',
  'Drinking places': '722410',
  'Electrical contractors': '238210',
  'Store that sells baked goods made elsewhere': '445291',
  'Bookkeeping and payroll services': '541215',
})) {
  const label = industryLeaves.find(item => item.endsWith(`(${code})`))
  if (label) previousNames.set(name, label)
}

export const restoreIndustry = (name: string) => previousNames.get(name) ?? name
