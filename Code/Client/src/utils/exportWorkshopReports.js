const sheetName = 'Theo workshop';
const ratingLevels = [1, 2, 3, 4, 5];
const reportColumns = [
  { label: 'Workshop', width: 44 },
  { label: 'Kết thúc (UTC)', width: 21 },
  { label: 'Đăng ký', width: 13 },
  { label: 'Vé chính thức', width: 16 },
  { label: 'Tham dự', width: 13 },
  { label: 'Số người vắng', width: 16 },
  { label: 'Tỷ lệ vắng', width: 14 },
  { label: 'Phản hồi', width: 13 },
  { label: 'Điểm TB / 5', width: 15 },
  ...ratingLevels.map((rating) => ({ label: `${rating} sao`, width: 9 })),
];

function numberCell(value, format = '#,##0') {
  return value == null ? null : { value, type: Number, format, align: 'right', alignVertical: 'center' };
}

export async function exportWorkshopReports(reports) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const rows = [
    [],
    [null, ...reportColumns.map((_, index) => ({
      value: index === 0 ? 'Báo cáo sau sự kiện' : '',
      fontSize: 14,
      fontWeight: 'bold',
      textColor: '#654537',
      bottomBorderColor: '#E5D5CA',
      bottomBorderStyle: 'thin',
    }))],
    [null, { value: sheetName, textColor: '#71594E' }],
    [],
    [null, {
      value: 'Số đăng ký gồm cả vé chờ và vé đã hủy. Tỷ lệ vắng tính trên số vé chính thức.',
      fontStyle: 'italic',
      textColor: '#71594E',
    }],
    [null, ...reportColumns.map(({ label }) => ({
      value: label,
      backgroundColor: '#FAF1EC',
      textColor: '#654537',
      fontWeight: 'bold',
      align: 'center',
      alignVertical: 'center',
    }))],
    ...reports.map((report) => [
      null,
      { value: report.title, type: String, wrap: true, alignVertical: 'center' },
      { value: new Date(report.end_at), type: Date, format: 'dd/mm/yyyy hh:mm', align: 'center', alignVertical: 'center' },
      numberCell(report.registration_count),
      numberCell(report.confirmed_count),
      numberCell(report.attended_count),
      numberCell(report.absent_count),
      numberCell(report.absence_rate == null ? null : report.absence_rate / 100, '0.00%'),
      numberCell(report.survey_count),
      numberCell(report.average_rating, '0.00'),
      ...ratingLevels.map((rating) => numberCell(report.rating_distribution[rating])),
    ]),
  ];

  await writeExcelFile(rows, {
    sheet: sheetName,
    columns: [{ width: 2 }, ...reportColumns.map(({ width }) => ({ width }))],
    stickyRowsCount: 6,
    stickyColumnsCount: 2,
    showGridLines: false,
    orientation: 'landscape',
  }, { fontFamily: 'Helvetica Neue', fontSize: 10 }).toFile('bao-cao-sau-su-kien.xlsx');
}
