import {fold} from './model.mjs';

export function entries(data, notices) {
  return (notices ? data.notices : data.records).map(row => {
    const report = data.reports[row.report];
    const bank = notices ? row.bank : report.bank;
    const info = data.banks[bank];
    const timing = row.effective || row.plan || '';
    const text = [row.address, row.city, row.province, row.destination, info.label,
      info.name, row.context, report?.note, timing, report?.through]
      .filter(Boolean).map(fold);
    return {...row, report, bank, info, text, timing};
  }).sort((a,b) => b.timing.localeCompare(a.timing) ||
    a.province.localeCompare(b.province) || a.city.localeCompare(b.city));
}
export function filter(rows, {bank, province, kind, query}) {
  const words = query.split(/\s+/).map(fold).filter(Boolean);
  return rows.filter(row => (!bank || row.bank === bank) &&
    (!province || row.province === province) && (!kind || row.kind === kind) &&
    words.every(word => row.text.some(part => part.includes(word))));
}
