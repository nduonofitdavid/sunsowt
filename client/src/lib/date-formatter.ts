export const getLocation = (location: string) => {
  const array = location.split(',');
  return array[array.length - 2];
}

export const dateMonthMap: Record<number, string> = {
  1: 'JAN',
  2: 'FEB',
  3: 'MAR',
  4: 'APR',
  5: 'MAY',
  6: 'JUN',
  7: 'JUL',
  8: 'AUG',
  9: 'SEP',
  10: 'OCT',
  11: 'NOV',
  12: 'DEC'
}

export const getDateNMonth = (date: string) => {
  const dateObj = new Date(date);
  return  `${dateObj.getDate()} ${dateMonthMap[dateObj.getMonth() + 1]}`
}
