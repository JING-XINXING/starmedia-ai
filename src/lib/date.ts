/**
 * 本地日历日 YYYY-MM-DD（与浏览器/Node 时区一致），用于「每日一次」类逻辑
 */
export function todayLocalYMD(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
