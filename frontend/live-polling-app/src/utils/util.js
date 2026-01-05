export const getVariant = (successRate) => {
  const value = Number(successRate) || 0;

  if (value <= 30) {
    return "danger";
  }
  if (value <= 50) {
    return "warning";
  }
  if (value <= 70) {
    return "info";
  }
  return "success";
};
