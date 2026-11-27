const programmeSlugs: Record<string, string> = {
  agriculture: 'bsc-agriculture',
  engineering: 'btech-agricultural-engineering',
  horticulture: 'bsc-horticulture',
  agribusiness: 'mba-agribusiness',
  agronomy: 'msc-agronomy',
  diploma: 'diploma-agriculture',
};

export function programmeGuidePath(id: string) {
  return '/' + (programmeSlugs[id] || id);
}
