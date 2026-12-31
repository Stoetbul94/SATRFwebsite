/** The New Year greeting leaves the homepage by itself at the end of 2 January, South African time. */
export const NEW_YEAR_ENDS = Date.parse('2027-01-03T00:00:00+02:00');

export const showNewYear = (now = Date.now()) => now < NEW_YEAR_ENDS;
