// Two of the clocks show the day of the month by a numbered ring of 31. at: the ring's own middle; day: what stands in
// its window as the model was drawn. The numbers run clockwise, so a later day comes in as the ring goes the other way.
// The Amsterdam clock's date disc carries strokes and no figures, so it has nothing to be set to.
export const DATES = { london: { part: 'date-ring', at: [0, 19.84], day: 23 }, roxbury: { part: 'date-disc', at: [0, 17.373], day: 21 } };
export const dateTurn = (id, day) => (DATES[id] ? (day - DATES[id].day) * Math.PI * 2 / 31 : 0);
