export const formatOrderDate = (value?: string | null): string => {
  if (!value || !value.trim()) {
    return "--";
  }

  const trimmed = value.trim();

  // Định dạng backend "dd-MM-yy" hoặc "dd-MM-yyyy" (hỗ trợ cả dấu '-' và '/')
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const month = dmyMatch[2].padStart(2, "0");
    const year = dmyMatch[3].length === 2 ? `20${dmyMatch[3]}` : dmyMatch[3];
    return `${day}/${month}/${year}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("vi-VN");
  }

  return trimmed;
};
