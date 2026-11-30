export function isControlCharacter(char: string) {
  const charCode = char.charCodeAt(0)
  return charCode <= 31 || charCode === 127
}
