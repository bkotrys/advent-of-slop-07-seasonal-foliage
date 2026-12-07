export const seasons = [
  { id: 'spring', name: 'Spring', mark: '春', term: 'Bud break', color: '#f9c9aa' },
  { id: 'summer', name: 'Summer', mark: '夏', term: 'Full canopy', color: '#c5e392' },
  { id: 'autumn', name: 'Autumn', mark: '秋', term: 'Leaf fall', color: '#ffab76' },
  { id: 'winter', name: 'Winter', mark: '冬', term: 'Dormancy', color: '#a3d5ea' },
] as const;
export type SeasonId = (typeof seasons)[number]['id'];
