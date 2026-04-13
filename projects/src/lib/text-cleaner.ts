/**
 * 清理对话文本，移除场景描述和动作描述，只保留纯对话内容
 * @param text 原始文本
 * @returns 清理后的对话内容
 */
export function cleanDialogueText(text: string): string {
  if (!text) return '';

  let cleanedText = text;

  // 移除括号内的场景描述和动作描述
  // 例如："（把手里的抱枕狠狠砸向沙发，声音带着哭腔）你好"
  // 清理后："你好"
  cleanedText = cleanedText.replace(/[(（][^)）]+[)）]/g, '');

  // 移除方括号内的描述
  // 例如："[带着哭腔说] 你好"
  cleanedText = cleanedText.replace(/\[[^\]]+\]/g, '');

  // 移除多余的空格和换行
  cleanedText = cleanedText.replace(/\s+/g, ' ').trim();

  return cleanedText;
}
